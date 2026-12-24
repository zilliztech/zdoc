---
title: "create_model_credential() | Cloud"
slug: /cloud-sdk/services/models/gateway/create_model_credential
sidebar_label: "create_model_credential()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create a model credential scoped to a project and region using `POST /v2/models/credentials`. | Cloud"
sidebar_position: 404
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_model_credential()

Create a model credential scoped to a project and region using `POST /v2/models/credentials`.

## Request syntax\{#request-syntax}

```python
create_model_credential(
    project_id: str | None = None,
    region_id: str | None = None,
    name: str | None = None,
    provider: str | None = None,
    auth_type: str | None = None,
    auth_config: Mapping[str, Any] | None = None,
    api_key: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `POST /v2/models/credentials`

**PARAMETERS:**

- **project_id** (*str | None*) -

    Identifier of the Zilliz Cloud project that scopes the model credential.
- **region_id** (*str | None*) -

    Identifier of the cloud region, such as `aws-us-west-2`, in which the credential is created.
- **name** (*str | None*) -

    Display name for the model credential.
- **provider** (*str | None*) -

    Identifier of the model provider for the credential.
- **auth_type** (*str | None*) -

    Type of authentication used for the model provider credential.
- **auth_config** (*Mapping[str, Any] | None*) -

    Authentication settings that are specific to the model provider.
- **api_key** (*str | None*) -

    API key for the model provider that is used to authenticate the credential.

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
    result = client.models.gateway.create_model_credential(
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
        region_id="aws-us-west-2",
        name="my-openai-credential",
        provider="openai",
        auth_type="API_KEY",
        api_key="YOUR_PROVIDER_API_KEY",
    )
```
