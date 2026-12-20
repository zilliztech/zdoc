---
title: "upload() | Cloud"
slug: /cloud-sdk/services/volumes/upload
sidebar_label: "upload()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Upload a local file or directory into a managed volume with multipart and retry support. | Cloud"
sidebar_position: 494
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# upload()

Upload a local file or directory into a managed volume with multipart and retry support.

Follows ``zilliz volume cp`` / ``s3 cp`` trailing-slash semantics when ``exact_path`` is omitted:
uploading a single file to a non-empty target without a trailing ``/`` (for example
``"volume://vol/dir/file.parquet"`` or ``remote_path="dir/file.parquet"``) writes directly to that
exact object key, whereas an empty target, a trailing ``/`` (``"dir/"``), or a directory source
treats ``remote_path`` as a target directory prefix. Pass ``exact_path=True`` or ``exact_path=False``
explicitly to override this inference.

## Request syntax\{#request-syntax}

```python
upload(
    volume_name: str,
    source: str | os.PathLike[str],
    remote_path: str = '',
    exact_path: bool | None = None,
    concurrency: int = 5,
    part_size: int = 0,
    policy: str = 'skip-if-same-size',
    max_retries: int = 5,
    retry_interval: float = 5,
    on_bytes: Callable[[int], None] | None = None,
    options: UploadOptions | None = None,
    storage_endpoint_override: str | None = None,
    timeout: float | tuple[float, float] | None = None,
) -> dict[str, Any]
```

**PARAMETERS:**

- **volume_name** (*str*) -

    **[REQUIRED]**

    Name of the volume.
- **source** (*str | os.PathLike[str]*) -

    **[REQUIRED]**

    Local file or directory to upload.
- **remote_path** (*str*) -

    Remote volume path.
- **exact_path** (*bool | None*) -

    Force exact object-key (`True`) or directory-prefix (`False`) upload semantics.
- **concurrency** (*int*) -

    Maximum number of concurrent upload parts.
- **part_size** (*int*) -

    Multipart upload part size in bytes (0 uses the default).
- **policy** (*str*) -

    Upload conflict policy (for example, `skip-if-same-size` or `overwrite`).
- **max_retries** (*int*) -

    Maximum number of retries.
- **retry_interval** (*float*) -

    Delay in seconds between upload retries.
- **on_bytes** (*Callable[[int], None] | None*) -

    Optional progress callback invoked with the number of bytes uploaded.
- **options** (*UploadOptions | None*) -

    Upload options bundle (`UploadOptions`); overrides the individual upload tuning parameters when provided.
- **storage_endpoint_override** (*str | None*) -

    Optional storage endpoint override.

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

*dict[str, Any]*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.volumes.upload(
        "incoming",
        "./local_datasets",
        remote_path="datasets/v1",
        policy="skip-if-same-size",
        concurrency=5,
    )
```
