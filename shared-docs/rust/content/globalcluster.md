# GlobalCluster

`GlobalCluster` manages a Zilliz Cloud global-cluster connection. A global-cluster endpoint presents one logical endpoint in front of multiple physical clusters. The SDK uses the endpoint's REST topology to find the writable primary, connects to that member cluster, and keeps the connection pointed at the current primary as the topology changes.

Global-cluster state is created and managed internally by the SDK. Application code continues to use the operations on [MilvusClientV2](MilvusClientV2.md); connection, authentication, and TLS options come from [ConnectConfig](ConnectConfig.md).

## Endpoint detection

A non-empty endpoint is treated as a global-cluster endpoint when its URI contains `global-cluster`, case-insensitively. The SDK obtains the topology from:

```text
<global-endpoint>/global-cluster/topology
```

Trailing slashes on the global endpoint are removed before the topology path is appended. The request uses the configured token as a bearer token when one is present.

Endpoint schemes follow these rules:

- With TLS enabled, an endpoint without a scheme uses `https`, and an explicit `http://` global endpoint is upgraded to `https://`. A member endpoint returned as `http://` is rejected rather than used, so credentials are not sent over plaintext.
- With TLS disabled, an endpoint without a scheme and an explicit `http://` endpoint use `http`. An explicit `https://` endpoint remains `https`.

Topology discovery uses the same connection timeout, custom CA certificate, client certificate and key, and TLS server-name override as the gRPC connection.

## Topology response

The topology REST response has the following fields:

| Field | Type | Description |
| --- | --- | --- |
| `code` | integer | `0` indicates success; a non-zero value is returned as an error. |
| `message` | string | Optional message used when `code` is non-zero. |
| `data.version` | integer | Version of the topology. |
| `data.clusters` | array | Member clusters in the topology. |
| `data.clusters[].clusterId` | string | Identifier of the member cluster. |
| `data.clusters[].endpoint` | string | Physical endpoint of the member cluster. |
| `data.clusters[].capability` | integer | Capability bitmask for the member cluster. |

The capability bitmask uses `0b01` for readable access and `0b10` for writable access. A cluster is selected as the primary when the writable bit is set; it does not need to have the readable bit set as well. If no cluster is writable, the topology has no usable primary and the cached topology is retained.

A missing `data` object, invalid JSON, or another malformed successful response is treated as a malformed response. A well-formed response with a non-zero `code` is treated as a definitive server error.

## Refresh and failover

The SDK starts a background topology refresh after the initial connection. The first scheduled refresh runs five minutes after startup, and later refreshes run at the same interval. A refresh failure leaves the cached topology and active connection unchanged.

Topology updates use these rules:

- When the primary is unchanged, a topology is committed only if its version is strictly newer than the cached version. This prevents a stale response from overwriting a fresher topology.
- When the primary endpoint changes, the SDK attempts failover even if the topology version is not newer. This also allows recovery when the topology service or its backing store restarts and resets its version counter.
- A new primary is used only after the SDK builds a gRPC channel and completes the `Connect` handshake with that member endpoint. If the handshake or channel rebuild fails, the previous primary remains active.
- Topology updates are applied serially so a concurrent or slower refresh cannot install an older primary over a newer one.

A gRPC `UNAVAILABLE` error also triggers topology discovery. This reactive probe is debounced for five seconds and is skipped while another probe is in flight, preventing a burst of retries from repeatedly fetching the topology. If the reactive fetch fails, the SDK attempts to reconnect to the currently cached primary without changing the topology.

## Connection reset

`reset_connection` rebuilds the channel to the current primary even when the primary has not changed. This makes updated credentials effective on the next request, including after [update_password](update_password.md). The new configuration is stored only after the channel rebuild succeeds; a failed rebuild leaves both the configuration and active channel untouched.

## Retry and timeout behavior

Topology discovery makes at most three attempts. Transport errors, body-read failures, HTTP `5xx` responses, HTTP `429` responses, and malformed successful responses are retried with bounded exponential backoff. Other HTTP client errors, such as a `4xx` response other than `429`, and well-formed responses with a non-zero `code` return immediately.

Backoff starts at one second, doubles up to ten seconds, and adds up to 10 percent jitter. Each HTTP request has a ten-second timeout. The complete discovery operation is also bounded by the `ConnectConfig` connection timeout, unless that timeout is zero.

## Lifetime

The background refresh task holds only a weak reference to `GlobalCluster`, so it does not keep the client state alive. Dropping the last strong reference cancels the task and stops further topology refreshes.
