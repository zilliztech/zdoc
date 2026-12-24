---
title: "probe_model_endpoint() | Cloud"
slug: /cloud-sdk/services/models/gateway/probe_model_endpoint
sidebar_label: "probe_model_endpoint()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Check connectivity and capabilities for a model credential or endpoint by sending `POST /v2/models/probe`. | Cloud"
sidebar_position: 414
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# probe_model_endpoint()

Check connectivity and capabilities for a model credential or endpoint by sending `POST /v2/models/probe`.

## Request syntax\{#request-syntax}

```python
probe_model_endpoint(
    project_id: str | None = None,
    region_id: str | None = None,
    mode: str | None = None,
    capability: str | None = None,
    provider: str | None = None,
    upstream_model: str | None = None,
    credential_id: str | None = None,
    auth_type: str | None = None,
    auth_config: Mapping[str, Any] | None = None,
    api_key: str | None = None,
    endpoint_url: str | None = None,
    vendor_region: str | None = None,
    dimension: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `POST /v2/models/probe`

**PARAMETERS:**

- **project_id** (*str | None*) -

    Identifier of the Zilliz Cloud project for the probe.
- **region_id** (*str | None*) -

    Identifier of the cloud region to probe (for example, `aws-us-west-2`).
- **mode** (*str | None*) -

    Mode of the model endpoint being probed: `OWN_KEY`, `ZILLIZ_PROXY`, `OWN_MODEL`, or `ZILLIZ_HOSTED`.
- **capability** (*str | None*) -

    Model capability to probe: `EMBEDDING`, `RERANK`, or `LLM`.
- **provider** (*str | None*) -

    Identifier of the model provider to probe.
- **upstream_model** (*str | None*) -

    Model identifier as defined by the upstream provider.
- **credential_id** (*str | None*) -

    Identifier of the model credential to probe.
- **auth_type** (*str | None*) -

    Type of authentication used by the provider credential.
- **auth_config** (*Mapping[str, Any] | None*) -

    Authentication settings specific to the provider.
- **api_key** (*str | None*) -

    API key for authenticating with the provider.
- **endpoint_url** (*str | None*) -

    URL of the upstream provider endpoint to probe.
- **vendor_region** (*str | None*) -

    Cloud region associated with the upstream provider, such as `us-east-1`.
- **dimension** (*int | None*) -

    Vector dimension of the model being probed.

**TRANSPORT PARAMETERS:**

Transport keyword arguments are omitted from the parameter list above; the method signature shows which ones the method accepts.

- **extra_query** (*Mapping[str, Any] | None*) -

    Additional query-string parameters merged into the request query. For region-plane operations, values that conflict with the client's `project_id` or `region_id` raise `ContextMismatchError`.
- **extra_body** (*Mapping[str, Any] | None*) -

    Additional JSON body fields merged into the request body on operations that send a body.
- **extra_headers** (*Mapping[str, str] | None*) -

    Additional HTTP headers merged into the request headers.
- **return_raw** (*bool*) -

    Return the full response envelope (`code` and `data`) instead of the unwrapped `data` payload. Not accepted by `iter_*` helpers.
- **timeout** (*float | tuple[float, float] | None*) -

    Request timeout in seconds (`(connect, read)` tuple or a single value); on connect helpers it is passed to the underlying client. `None` uses the client default (`(10.0, 60.0)` for HTTP; SSE requests default to `(10.0, 310.0)`). On polling helpers that also accept `poll_interval`, `timeout` bounds the overall wait and `request_timeout` bounds each HTTP request.
- **max_pages** (*int*) -

    Maximum number of pages walked by `iter_*` helpers.
- **poll_interval** (*float*) -

    Delay in seconds between status polls on helpers that wait for a terminal state.
- **stream** (*bool*) -

    Request a streaming response on streaming methods.

HTTP `GET` requests are retried up to 3 attempts with exponential backoff (`0.5s`, `1.0s`) on timeouts, connection errors, and HTTP `500`/`502`/`503`/`504`; other methods are not retried automatically.

**RETURN TYPE:**

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.models.gateway.probe_model_endpoint(
        capability="EMBEDDING",
        provider="openai",
        upstream_model="text-embedding-3-small",
        credential_id="cred-xxxxxxxx",
    )
```
