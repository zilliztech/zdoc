---
title: "delete_files() | Cloud"
slug: /cloud-sdk/services/volumes/delete_files
sidebar_label: "delete_files()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "在托管 volume 内同步删除文件或目录前缀。 | Cloud"
sidebar_position: 479
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# delete_files()

在托管 volume 内同步删除文件或目录前缀。

Accepts explicit args or a ``volume://<volume_name>/<path>`` URI. For very large directories
where the server hits its per-request time budget and returns ``truncated=True``, repeats the
synchronous batch delete call until all objects under the prefix are removed.

## 请求语法\{#request-syntax}

```python
delete_files(
    volume_name: str,
    prefix: str | None = None,
    dir: bool = False,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> dict[str, Any]
```

**参数:**

- **volume_name** (*str*) -

    **[REQUIRED]**

    Name of the volume.
- **prefix** (*str | None*) -

    Relative file path or directory prefix.
- **dir** (*bool*) -

    When true, delete a directory prefix recursively; false deletes a single file.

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
    result = client.volumes.delete_files(
        volume_name="incoming",
        prefix="samples/",
        dir=True,
    )
```
