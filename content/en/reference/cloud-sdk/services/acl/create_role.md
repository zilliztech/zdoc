---
title: "create_role() | Cloud"
slug: /cloud-sdk/services/acl/create_role
sidebar_label: "create_role()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Creates a custom ACL role scoped to a project by sending a POST request to /v2/roles, with a role name, policies, and optional description. | Cloud"
sidebar_position: 7
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_role()

Creates a custom ACL role scoped to a project by sending a POST request to /v2/roles, with a role name, policies, and optional description.

## Request syntax\{#request-syntax}

```python
create_role(
    project_id: str,
    role_name: str,
    policies: Sequence[Mapping[str, Any]],
    description: str | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**

    Identifier of the Zilliz Cloud project in which the custom role is created.
- **role_name** (*str*) -

    **[REQUIRED]**

    Name of the custom ACL role to create.
- **policies** (*Sequence[Mapping[str, Any]]*) -

    **[REQUIRED]**

    Policy statements to attach to the custom role.
- **description** (*str | None*) -

    Optional description for the custom ACL role.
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
    result = client.acl.create_role(
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
        role_name="my-role",
        policies=[{"resourceType": "project", "resources": ["*"], "privileges": ["view"]}],
    )
```
