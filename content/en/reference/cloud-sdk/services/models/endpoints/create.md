---
title: "create() | Cloud"
slug: /cloud-sdk/services/models/endpoints/create
sidebar_label: "create()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create a project-scoped model endpoint in `OWN_KEY` or `OWN_MODEL` mode (`POST /v2/models/endpoints`). | Cloud"
sidebar_position: 398
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create()

Create a project-scoped model endpoint in `OWN_KEY` or `OWN_MODEL` mode (`POST /v2/models/endpoints`).

## Request syntax\{#request-syntax}

```python
create(
    model_name: str,
    mode: str,
    capability: str,
    provider: str,
    upstream_model: str,
    credential_id: str | None = None,
    endpoint_url: str | None = None,
    vendor_region: str | None = None,
    exposure: str | None = None,
    rpm_limit: int | None = None,
    tpm_limit: int | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **model_name** (*str*) -

    **[REQUIRED]**

    Name assigned to the model endpoint.
- **mode** (*str*) -

    **[REQUIRED]**

    Mode for the model endpoint, one of `OWN_KEY`, `ZILLIZ_PROXY`, `OWN_MODEL`, or `ZILLIZ_HOSTED`.
- **capability** (*str*) -

    **[REQUIRED]**

    Capability for the model endpoint: `EMBEDDING`, `RERANK`, or `LLM`.
- **provider** (*str*) -

    **[REQUIRED]**

    Identifier of the model provider.
- **upstream_model** (*str*) -

    **[REQUIRED]**

    Identifier of the upstream model.
- **credential_id** (*str | None*) -

    Identifier of a model credential.
- **endpoint_url** (*str | None*) -

    URL of the upstream provider endpoint.
- **vendor_region** (*str | None*) -

    Region of the provider, such as `us-east-1`.
- **exposure** (*str | None*) -

    Exposure mode for the endpoint.
- **rpm_limit** (*int | None*) -

    Maximum number of requests per minute for the model endpoint.
- **tpm_limit** (*int | None*) -

    Maximum number of tokens per minute for the model endpoint.
- **project_id** (*str | None*) -

    Zilliz Cloud project identifier.
- **region_id** (*str | None*) -

    Cloud region identifier, for example `aws-us-west-2`.
- **kwargs** -

    Extra keyword arguments passed through to the underlying client call or operation.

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
    result = client.models.endpoints.create(
        model_name="my-embedding-endpoint",
        mode="OWN_KEY",
        capability="EMBEDDING",
        provider="openai",
        upstream_model="text-embedding-3-small",
        credential_id="cred-xxxxxxxx",
    )
```
