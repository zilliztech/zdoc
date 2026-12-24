---
title: "create_acl_role() | Cloud"
slug: /cloud-sdk/services/acl/create_acl_role
sidebar_label: "create_acl_role()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Creates an ACL role in a project by sending a POST request to /v2/roles, using the provided role name, policies, and optional description. | Cloud"
sidebar_position: 6
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_acl_role()

Creates an ACL role in a project by sending a POST request to /v2/roles, using the provided role name, policies, and optional description.

## Request syntax\{#request-syntax}

```python
create_acl_role(
    project_id: str,
    role_name: str,
    policies: list[Mapping[str, Any]],
    description: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/roles`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**

    Identifier of the Zilliz Cloud project where the role is created.
- **role_name** (*str*) -

    **[REQUIRED]**

    Name to give the ACL role being created.
- **policies** (*list[Mapping[str, Any]]*) -

    **[REQUIRED]**

    Policy statements to assign to the new role.
- **description** (*str | None*) -

    Optional text describing the ACL role.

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
    result = client.acl.create_acl_role(
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
        role_name="my-role",
        policies=[{"resourceType": "project", "resources": ["*"], "privileges": ["view"]}],
    )
```
