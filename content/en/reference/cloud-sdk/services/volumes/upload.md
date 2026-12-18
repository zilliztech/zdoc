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
- **source** (*str | os.PathLike[str]*) -

    **[REQUIRED]**
- **remote_path** (*str*) -
- **exact_path** (*bool | None*) -
- **concurrency** (*int*) -
- **part_size** (*int*) -
- **policy** (*str*) -
- **max_retries** (*int*) -
- **retry_interval** (*float*) -
- **on_bytes** (*Callable[[int], None] | None*) -
- **options** (*UploadOptions | None*) -
- **storage_endpoint_override** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*dict[str, Any]*
