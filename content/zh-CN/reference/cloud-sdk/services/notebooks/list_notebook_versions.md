---
title: "list_notebook_versions() | Cloud"
slug: /cloud-sdk/services/notebooks/list_notebook_versions
sidebar_label: "list_notebook_versions()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "按最新优先顺序检索 Notebook 已保存的 HISTORY 版本（GET /v2/notebooks/\\{notebookId\\}/versions）。 | Cloud"
sidebar_position: 235
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_notebook_versions()

按最新优先顺序检索 Notebook 已保存的 HISTORY 版本（GET /v2/notebooks/\{notebookId\}/versions）。

## 请求语法\{#request-syntax}

```python
list_notebook_versions(
    notebook_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    before_version_no: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API 操作: `GET /v2/notebooks/{notebookId}/versions`

**参数:**

- **notebook_id** (*str*) -

    **[REQUIRED]**

    Identifier of the Notebook.
- **project_id** (*str | None*) -

    Identifier of the Zilliz Cloud project.
- **region_id** (*str | None*) -

    Identifier of the cloud region (for example, `aws-us-west-2`).
- **before_version_no** (*int | None*) -

    Only return Notebook versions older than this version number.
- **limit** (*int | None*) -

    Maximum number of items to return.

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

**分页:** 分页模式 `before_version`, page=`before_version_no`, size=`limit`, items=`records`, cursor=`nextBeforeVersionNo`

**迭代:** `iter_notebook_versions(...)` walks every page of this operation — see [`iter_notebook_versions()`](./iter_notebook_versions.md).

**返回类型:**

*Any*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.notebooks.list_notebook_versions(
        notebook_id="nb-xxxxxxxx",
        limit=10,
    )
```
