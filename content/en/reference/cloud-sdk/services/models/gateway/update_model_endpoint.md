---
title: "update_model_endpoint() | Cloud"
slug: /cloud-sdk/services/models/gateway/update_model_endpoint
sidebar_label: "update_model_endpoint()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Modify a model endpoint scoped to a project and region (PATCH /v2/models/endpoints/\\{endpointId\\}). | Cloud"
sidebar_position: 416
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# update_model_endpoint()

Modify a model endpoint scoped to a project and region (PATCH /v2/models/endpoints/\{endpointId\}).

## Request syntax\{#request-syntax}

```python
update_model_endpoint(
    endpoint_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    upstream_model: str | None = None,
    credential_id: str | None = None,
    endpoint_url: str | None = None,
    vendor_region: str | None = None,
    exposure: str | None = None,
    status: str | None = None,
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

**RESTFUL API:** RESTful API operation: `PATCH /v2/models/endpoints/{endpointId}`

**PARAMETERS:**

- **endpoint_id** (*str*) -

    **[REQUIRED]**

    ID of the model endpoint to update.
- **project_id** (*str | None*) -

    Identifier for the Zilliz Cloud project.
- **region_id** (*str | None*) -

    Cloud region identifier for the endpoint, for example `aws-us-west-2`.
- **upstream_model** (*str | None*) -

    Identifier for the upstream model.
- **credential_id** (*str | None*) -

    Identifier of the model credential.
- **endpoint_url** (*str | None*) -

    URL of the upstream provider endpoint.
- **vendor_region** (*str | None*) -

    The provider's region (for example, `us-east-1`).
- **exposure** (*str | None*) -

    Exposure mode configured for the endpoint.
- **status** (*str | None*) -

    Status assigned to the model endpoint.
- **rpm_limit** (*int | None*) -

    Maximum requests per minute allowed for the model endpoint.
- **tpm_limit** (*int | None*) -

    Limit, in tokens per minute, applied to the model endpoint.
- **tags** (*list[str] | None*) -

    Tags to associate with the endpoint.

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
    result = client.models.gateway.update_model_endpoint(
        endpoint_id="ep-xxxxxxxx",
        exposure="PRIVATE",
        status="ACTIVE",
    )
```
