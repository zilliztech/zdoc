---
title: "modify_project() | Cloud"
slug: /cloud-sdk/services/projects/modify_project
sidebar_label: "modify_project()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "通过发送 `PATCH /v2/projects/{projectId}` 来对项目应用更新。 | Cloud"
sidebar_position: 140
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# modify_project()

通过发送 `PATCH /v2/projects/{projectId}` 来对项目应用更新。

## 请求语法\{#request-syntax}

```python
modify_project(
    project_id: str,
    org_id: str | None = None,
    project_name: str | None = None,
    description: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** 同一操作见 RESTful API 参考： [RESTful API](/reference/restful) — `PATCH /v2/projects/{projectId}`

**参数:**

- **project_id** (*str*) -

    **[REQUIRED]**

    Identifier of the Zilliz Cloud project.
- **org_id** (*str | None*) -

    Organization ID.
- **project_name** (*str | None*) -

    Project name (at most 50 characters).
- **description** (*str | None*) -

    Optional description of the resource.

**传输层参数:**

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

**返回类型:**

*Any*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.projects.modify_project(
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
        project_name="my-project-renamed",
        description="Updated from the Python SDK.",
    )
```
