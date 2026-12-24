---
title: "update_role() | Cloud"
slug: /cloud-sdk/services/acl/update_role
sidebar_label: "update_role()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Update a custom ACL role's name, description, and policies through `PUT /v2/roles/{roleId}`. | Cloud"
sidebar_position: 38
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# update_role()

Update a custom ACL role's name, description, and policies through `PUT /v2/roles/{roleId}`.

## Request syntax\{#request-syntax}

```python
update_role(
    role_id: str,
    project_id: str | None = None,
    role_name: str | None = None,
    description: str | None = None,
    policies: Sequence[Mapping[str, Any]] | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **role_id** (*str*) -

    **[REQUIRED]**

    Identifier for the role.
- **project_id** (*str | None*) -

    Identifier for the Zilliz Cloud project.
- **role_name** (*str | None*) -

    Name for the role.
- **description** (*str | None*) -

    Optional text describing the resource.
- **policies** (*Sequence[Mapping[str, Any]] | None*) -

    Policy statements associated with the role.
- **kwargs** -

    Extra keyword arguments passed through to the underlying client or operation.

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
    result = client.acl.update_role(role_id="role-xxxxxxxx")
```
