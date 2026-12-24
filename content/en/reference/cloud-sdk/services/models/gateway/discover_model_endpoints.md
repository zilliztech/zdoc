---
title: "discover_model_endpoints() | Cloud"
slug: /cloud-sdk/services/models/gateway/discover_model_endpoints
sidebar_label: "discover_model_endpoints()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Discover callable upstream models using a saved credential or connection target (POST /v2/models/discover). | Cloud"
sidebar_position: 408
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# discover_model_endpoints()

Discover callable upstream models using a saved credential or connection target (POST /v2/models/discover).

## Request syntax\{#request-syntax}

```python
discover_model_endpoints(
    project_id: str | None = None,
    region_id: str | None = None,
    mode: str | None = None,
    provider: str | None = None,
    credential_id: str | None = None,
    auth_type: str | None = None,
    auth_config: Mapping[str, Any] | None = None,
    api_key: str | None = None,
    endpoint_url: str | None = None,
    vendor_region: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `POST /v2/models/discover`

**PARAMETERS:**

- **project_id** (*str | None*) -

    Zilliz Cloud project identifier.
- **region_id** (*str | None*) -

    Cloud region identifier, such as `aws-us-west-2`.
- **mode** (*str | None*) -

    Endpoint mode to use, one of `OWN_KEY`, `ZILLIZ_PROXY`, `OWN_MODEL`, or `ZILLIZ_HOSTED`.
- **provider** (*str | None*) -

    Identifier of the model provider.
- **credential_id** (*str | None*) -

    Identifier of the model credential.
- **auth_type** (*str | None*) -

    Type of authentication used by the provider credential.
- **auth_config** (*Mapping[str, Any] | None*) -

    Authentication settings specific to the provider.
- **api_key** (*str | None*) -

    API key for the provider, used for authentication.
- **endpoint_url** (*str | None*) -

    URL of the upstream provider endpoint.
- **vendor_region** (*str | None*) -

    Region of the upstream provider, for example `us-east-1`.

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
    result = client.models.gateway.discover_model_endpoints(
        provider="openai",
        credential_id="cred-xxxxxxxx",
    )
```
