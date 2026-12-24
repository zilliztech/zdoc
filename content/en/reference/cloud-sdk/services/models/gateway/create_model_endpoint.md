---
title: "create_model_endpoint() | Cloud"
slug: /cloud-sdk/services/models/gateway/create_model_endpoint
sidebar_label: "create_model_endpoint()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create a model endpoint for a project and region in `OWN_KEY` or `OWN_MODEL` mode using `POST /v2/models/endpoints`. | Cloud"
sidebar_position: 405
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_model_endpoint()

Create a model endpoint for a project and region in `OWN_KEY` or `OWN_MODEL` mode using `POST /v2/models/endpoints`.

## Request syntax\{#request-syntax}

```python
create_model_endpoint(
    project_id: str | None = None,
    region_id: str | None = None,
    model_name: str | None = None,
    mode: str | None = None,
    capability: str | None = None,
    provider: str | None = None,
    upstream_model: str | None = None,
    credential_id: str | None = None,
    endpoint_url: str | None = None,
    vendor_region: str | None = None,
    exposure: str | None = None,
    rpm_limit: int | None = None,
    tpm_limit: int | None = None,
    tags: list[str] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `POST /v2/models/endpoints`

**PARAMETERS:**

- **project_id** (*str | None*) -

    Identifier of the Zilliz Cloud project that owns the endpoint.
- **region_id** (*str | None*) -

    Cloud region identifier for the new endpoint, such as `aws-us-west-2`.
- **model_name** (*str | None*) -

    Name assigned to the model endpoint.
- **mode** (*str | None*) -

    Creation mode for the model endpoint: `OWN_KEY`, `ZILLIZ_PROXY`, `OWN_MODEL`, or `ZILLIZ_HOSTED`.
- **capability** (*str | None*) -

    Capability of the model endpoint: `EMBEDDING`, `RERANK`, or `LLM`.
- **provider** (*str | None*) -

    Identifier of the provider serving the model.
- **upstream_model** (*str | None*) -

    Identifier of the model on the provider side.
- **credential_id** (*str | None*) -

    Identifier of the model credential associated with the endpoint.
- **endpoint_url** (*str | None*) -

    URL of the upstream provider endpoint.
- **vendor_region** (*str | None*) -

    Provider-side region, such as `us-east-1`.
- **exposure** (*str | None*) -

    Exposure mode configured for the model endpoint.
- **rpm_limit** (*int | None*) -

    Request-rate limit, in requests per minute, for the model endpoint.
- **tpm_limit** (*int | None*) -

    Token-rate limit, in tokens per minute, for the model endpoint.
- **tags** (*list[str] | None*) -

    Tags to associate with the model endpoint.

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
    result = client.models.gateway.create_model_endpoint(
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
        region_id="aws-us-west-2",
        model_name="my-embedding-endpoint",
        mode="OWN_KEY",
        capability="EMBEDDING",
        provider="openai",
        upstream_model="text-embedding-3-small",
        credential_id="cred-xxxxxxxx",
    )
```
