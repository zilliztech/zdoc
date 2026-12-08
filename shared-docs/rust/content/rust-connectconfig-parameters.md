| Parameter | Type | Default | Description |
| --- | --- | --- | --- |
| `uri` | `String` | `"http://localhost:19530"` | Connection URI. For Zilliz Cloud, use one of the three Cloud endpoints: `https://{cluster-id}.{region}.vectordb.zillizcloud.com:19530` (Dedicated cluster), `https://{project-id}.{region}.api.zillizcloud.com` (project endpoint for on-demand compute), or `https://{global-cluster-id}.global-cluster.vectordb.zillizcloud.com` (global cluster). |
| `token` | `Option<String>` | `None` | Access token in the form `username:password`, base64-encoded before being sent as gRPC `authorization` metadata. An explicitly set token takes precedence over `username` and `password`. |
| `username` | `Option<String>` | `None` | Username used with `password` to form the authentication credential. |
| `password` | `Option<String>` | `None` | Password used with `username` to form the authentication credential. |
| `tls_server_name` | `Option<String>` | `None` | Overrides the DNS name used to verify the Milvus server's TLS certificate. |
| `secure` | `bool` | `false` | Whether to upgrade the connection to TLS even when the URI scheme is `http://` or omitted. |
| `ca_certificate` | `Option<String>` | `None` | Path to a PEM-encoded custom CA certificate file. |
| `client_certificate` | `Option<String>` | `None` | Path to the PEM-encoded client certificate file used for mutual TLS. |
| `client_key` | `Option<String>` | `None` | Path to the PEM-encoded client private-key file used for mutual TLS. |
| `connect_timeout` | `Duration` | `10s` | Maximum time `ClientV2::new` waits for Milvus to become ready. |
| `rpc_timeout` | `Duration` | `Duration::ZERO` | Timeout applied to each RPC attempt; `ZERO` disables the timeout. |
| `keepalive_time` | `Duration` | `10s` | Time between HTTP/2 keep-alive probes sent to the server. |
| `keepalive_timeout` | `Duration` | `5s` | Timeout for the server to respond to a keep-alive probe. |
| `keepalive_while_idle` | `bool` | `true` | Whether to send keep-alive probes while the connection is idle. |
| `zstd_compression` | `bool` | `false` | Whether to enable zstd compression for outgoing and incoming gRPC messages. |
| `database` | `String` | `""` | Database selected on connection; the `default` database is used when empty. |
| `retry` | `RetryConfig` | `RetryConfig::new()` | Retry policy applied to V2 RPC calls. See [RetryConfig](RetryConfig.md). |
| `telemetry` | `TelemetryConfig` | `TelemetryConfig::new()` | Client-side telemetry settings. See [TelemetryConfig](TelemetryConfig.md). |
