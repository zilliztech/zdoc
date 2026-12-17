---
title: "volumes | Cloud"
slug: /cloud-sdk/services/volumes
sidebar_label: "volumes"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Unified Volume client combining Z02 control-plane operations and Z06 data-plane read/upload. | Cloud"
sidebar_position: 25
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# volumes

Unified Volume client combining Z02 control-plane operations and Z06 data-plane read/upload.

## Client\{#client}
- Client: `VolumesClient` — `client.volumes`
- Data plane

Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter tables.

## Methods\{#methods}

### `list_volumes`\{#volumes-list_volumes}

List Volumes (GET /v2/volumes).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/volumes`

```python
list_volumes(project_id: str | None = None, page_size: int | None = None, current_page: int | None = None, type: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `page_size` | `int \| None` |  | `None` |
| `current_page` | `int \| None` |  | `None` |
| `type` | `str \| None` |  | `None` |

**Pagination:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`volumes`, count=`count`

**Iteration:** `iter_volumes(...)` walks every page of this operation — see [`iter_volumes`](#volumes-iter_volumes).

### `iter_volumes`\{#volumes-iter_volumes}

Iterate all items from list_volumes across pages.

```python
iter_volumes(project_id: str | None = None, page_size: int | None = None, current_page: int | None = None, type: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `page_size` | `int \| None` |  | `None` |
| `current_page` | `int \| None` |  | `None` |
| `type` | `str \| None` |  | `None` |

### `apply_volume`\{#volumes-apply_volume}

Apply for Volume Upload Credentials (POST /v2/volumes/apply).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/volumes/apply`

```python
apply_volume(volume_name: str | None = None, project_id: str | None = None, region_id: str | None = None, cluster_id: str | None = None, path: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `volume_name` | `str \| None` |  | `None` |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `cluster_id` | `str \| None` |  | `None` |
| `path` | `str \| None` |  | `None` |

### `create_volume`\{#volumes-create_volume}

Create Volume (POST /v2/volumes/create).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/volumes/create`

```python
create_volume(project_id: str, region_id: str, volume_name: str, type: str | None = None, description: str | None = None, storage_integration_id: str | None = None, path: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `region_id` | `str` | Yes |  |
| `volume_name` | `str` | Yes |  |
| `type` | `str \| None` |  | `None` |
| `description` | `str \| None` |  | `None` |
| `storage_integration_id` | `str \| None` |  | `None` |
| `path` | `str \| None` |  | `None` |

### `presign_volume_read`\{#volumes-presign_volume_read}

Presign a Volume File for Download (POST /v2/volumes/presignRead).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/volumes/presignRead`

```python
presign_volume_read(volume_name: str, relative_path: str, expire_seconds: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `volume_name` | `str` | Yes |  |
| `relative_path` | `str` | Yes |  |
| `expire_seconds` | `int \| None` |  | `None` |

### `delete_volume`\{#volumes-delete_volume}

Delete Volume (DELETE /v2/volumes/\{VOLUME_NAME\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `DELETE /v2/volumes/{VOLUME_NAME}`

```python
delete_volume(volume_name: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `volume_name` | `str` | Yes |  |

### `describe_volume`\{#volumes-describe_volume}

Describe Volume (GET /v2/volumes/\{VOLUME_NAME\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/volumes/{VOLUME_NAME}`

```python
describe_volume(volume_name: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `volume_name` | `str` | Yes |  |

### `modify_volume`\{#volumes-modify_volume}

Update Volume (PATCH /v2/volumes/\{VOLUME_NAME\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `PATCH /v2/volumes/{VOLUME_NAME}`

```python
modify_volume(volume_name: str, description: str, org_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `volume_name` | `str` | Yes |  |
| `description` | `str` | Yes |  |
| `org_id` | `str \| None` |  | `None` |

### `delete_volume_files`\{#volumes-delete_volume_files}

Delete Volume Files (DELETE /v2/volumes/\{VOLUME_NAME\}/files).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `DELETE /v2/volumes/{VOLUME_NAME}/files`

```python
delete_volume_files(volume_name: str, prefix: str, dir: bool, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `volume_name` | `str` | Yes |  |
| `prefix` | `str` | Yes |  |
| `dir` | `bool` | Yes |  |

### `list_volume_files`\{#volumes-list_volume_files}

List Volume Files (GET /v2/volumes/\{VOLUME_NAME\}/files).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/volumes/{VOLUME_NAME}/files`

```python
list_volume_files(volume_name: str, prefix: str | None = None, continuation_token: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `volume_name` | `str` | Yes |  |
| `prefix` | `str \| None` |  | `None` |
| `continuation_token` | `str \| None` |  | `None` |

### `presign_read`\{#volumes-presign_read}

Request a presigned read URL for a Volume file or ``volume://`` URI and return a PresignedReadObject.

```python
presign_read(volume_name: str, relative_path: str | None = None, expire_seconds: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, timeout: float | tuple[float, float] | None = None) -> PresignedReadObject
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `volume_name` | `str` | Yes |  |
| `relative_path` | `str \| None` |  | `None` |
| `expire_seconds` | `int \| None` |  | `None` |

### `get_read_url`\{#volumes-get_read_url}

Request a presigned read URL string for an object in a volume.

```python
get_read_url(volume_name: str, relative_path: str | None = None, expire_seconds: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, timeout: float | tuple[float, float] | None = None) -> str
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `volume_name` | `str` | Yes |  |
| `relative_path` | `str \| None` |  | `None` |
| `expire_seconds` | `int \| None` |  | `None` |

### `apply_upload_credentials`\{#volumes-apply_upload_credentials}

Request temporary object-storage upload credentials via POST /v2/volumes/apply.

```python
apply_upload_credentials(volume_name: str | None = None, path: str | None = None, project_id: str | None = None, region_id: str | None = None, cluster_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> dict[str, Any]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `volume_name` | `str \| None` |  | `None` |
| `path` | `str \| None` |  | `None` |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `cluster_id` | `str \| None` |  | `None` |

### `upload`\{#volumes-upload}

Upload a local file or directory into a managed volume with multipart and retry support.

```python
upload(volume_name: str, source: str | os.PathLike[str], remote_path: str = '', exact_path: bool | None = None, concurrency: int = 5, part_size: int = 0, policy: str = 'skip-if-same-size', max_retries: int = 5, retry_interval: float = 5, on_bytes: Callable[[int], None] | None = None, options: UploadOptions | None = None, storage_endpoint_override: str | None = None, timeout: float | tuple[float, float] | None = None) -> dict[str, Any]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `volume_name` | `str` | Yes |  |
| `source` | `str \| os.PathLike[str]` | Yes |  |
| `remote_path` | `str` |  | `''` |
| `exact_path` | `bool \| None` |  | `None` |
| `concurrency` | `int` |  | `5` |
| `part_size` | `int` |  | `0` |
| `policy` | `str` |  | `'skip-if-same-size'` |
| `max_retries` | `int` |  | `5` |
| `retry_interval` | `float` |  | `5` |
| `on_bytes` | `Callable[[int], None] \| None` |  | `None` |
| `options` | `UploadOptions \| None` |  | `None` |
| `storage_endpoint_override` | `str \| None` |  | `None` |

### `list_files`\{#volumes-list_files}

List one page of files and directories in a volume (accepts explicit args or ``volume://`` URI).

```python
list_files(volume_name: str, prefix: str | None = None, continuation_token: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> dict[str, Any]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `volume_name` | `str` | Yes |  |
| `prefix` | `str \| None` |  | `None` |
| `continuation_token` | `str \| None` |  | `None` |

**Iteration:** `iter_files(...)` walks every page of this operation — see [`iter_files`](#volumes-iter_files).

### `iter_files`\{#volumes-iter_files}

Iterate file and directory items across pages in a volume (optionally expanding directories recursively).

```python
iter_files(volume_name: str, prefix: str | None = None, recursive: bool = False, max_pages: int = 1000, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `volume_name` | `str` | Yes |  |
| `prefix` | `str \| None` |  | `None` |
| `recursive` | `bool` |  | `False` |

### `delete_files`\{#volumes-delete_files}

Synchronously delete a file or directory prefix inside a managed volume.

```python
delete_files(volume_name: str, prefix: str | None = None, dir: bool = False, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> dict[str, Any]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `volume_name` | `str` | Yes |  |
| `prefix` | `str \| None` |  | `None` |
| `dir` | `bool` |  | `False` |

### `read_bytes`\{#volumes-read_bytes}

Download and return the full bytes of a volume object.

```python
read_bytes(volume_name: str, relative_path: str | None = None, expire_seconds: int | None = None, timeout: float | tuple[float, float] | None = None) -> bytes
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `volume_name` | `str` | Yes |  |
| `relative_path` | `str \| None` |  | `None` |
| `expire_seconds` | `int \| None` |  | `None` |

### `download`\{#volumes-download}

Download a single volume file or recursive directory prefix to local disk.

```python
download(volume_name: str, remote_path: str | os.PathLike[str], dest: str | os.PathLike[str] | None = None, recursive: bool = False, overwrite: bool = True, chunk_size: int = 65536, expire_seconds: int | None = None, timeout: float | tuple[float, float] | None = None) -> Path | list[Path]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `volume_name` | `str` | Yes |  |
| `remote_path` | `str \| os.PathLike[str]` | Yes |  |
| `dest` | `str \| os.PathLike[str] \| None` |  | `None` |
| `recursive` | `bool` |  | `False` |
| `overwrite` | `bool` |  | `True` |
| `chunk_size` | `int` |  | `65536` |
| `expire_seconds` | `int \| None` |  | `None` |

### `arrow_fs`\{#volumes-arrow_fs}

Return a PyArrow FileSystem backed by this Volume (for Ray Data, PyArrow, and Parquet).

```python
arrow_fs(volume_name: str, prefix: str = '', expire_seconds: int | None = None, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `volume_name` | `str` | Yes |  |
| `prefix` | `str` |  | `''` |
| `expire_seconds` | `int \| None` |  | `None` |
