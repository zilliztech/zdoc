---
title: "clone() | Cloud"
slug: /cloud-sdk/services/notebooks/clone
sidebar_label: "clone()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "通过复制现有 Notebook 的单元格、计算规格和默认环境来创建新 Notebook。 | Cloud"
sidebar_position: 177
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# clone()

通过复制现有 Notebook 的单元格、计算规格和默认环境来创建新 Notebook。

Omit ``folder_id`` (and leave ``to_root=False``) to keep the source Notebook's folder.
Pass ``to_root=True`` (or ``folder_id=""``) to clone into the project root.

## 请求语法\{#request-syntax}

```python
clone(
    notebook_id: str,
    name: str,
    folder_id: str | None = None,
    to_root: bool = False,
    version_id: str | None = None,
    request_id: str | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    timeout: float | tuple[float, float] | None = None,
) -> dict[str, Any]
```

**参数:**

- **notebook_id** (*str*) -

    **[REQUIRED]**

    Identifier of the Notebook.
- **name** (*str*) -

    **[REQUIRED]**

    Resource name.
- **folder_id** (*str | None*) -

    Notebook folder ID; an empty string selects the project root where supported.
- **to_root** (*bool*) -

    Clone into the project root instead of keeping the source folder.
- **version_id** (*str | None*) -

    Notebook version ID.
- **request_id** (*str | None*) -

    Idempotency request ID for the Notebook mutation.
- **project_id** (*str | None*) -

    Identifier of the Zilliz Cloud project.
- **region_id** (*str | None*) -

    Identifier of the cloud region (for example, `aws-us-west-2`).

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

*dict[str, Any]*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.notebooks.clone(
        notebook_id="nb-xxxxxxxx",
        name="my-resource",
    )
```
