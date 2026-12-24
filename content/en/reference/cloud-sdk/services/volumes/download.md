---
title: "download() | Cloud"
slug: /cloud-sdk/services/volumes/download
sidebar_label: "download()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Download a single file or a directory prefix recursively from a volume to local disk. | Cloud"
sidebar_position: 483
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# download()

Download a single file or a directory prefix recursively from a volume to local disk.

Two call forms are supported: ``download(volume_name, remote_path, dest)`` and ``download("volume://<volume_name>/<path>", dest)``.

## Request syntax\{#request-syntax}

```python
download(
    volume_name: str,
    remote_path: str | os.PathLike[str],
    dest: str | os.PathLike[str] | None = None,
    recursive: bool = False,
    overwrite: bool = True,
    chunk_size: int = 65536,
    expire_seconds: int | None = None,
    timeout: float | tuple[float, float] | None = None,
) -> Path | list[Path]
```

**PARAMETERS:**

- **volume_name** (*str*) -

    **[REQUIRED]**

    Name of the volume to download from.
- **remote_path** (*str | os.PathLike[str]*) -

    **[REQUIRED]**

    Remote path within the volume to retrieve.
- **dest** (*str | os.PathLike[str] | None*) -

    Local path where the downloaded content is placed.
- **recursive** (*bool*) -

    Whether to include subdirectories in the download.
- **overwrite** (*bool*) -

    Whether existing local files are replaced during the download.
- **chunk_size** (*int*) -

    Size in bytes of each chunk used for the download.
- **expire_seconds** (*int | None*) -

    Lifetime, in seconds, of the presigned URL; valid values range from 1 to 43200.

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

*Path | list[Path]*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.volumes.download(
        "incoming",
        "samples/records.parquet",
        "./records.parquet",
        overwrite=True,
    )
```
