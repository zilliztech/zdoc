---
title: "restore_cluster_backup() | Cloud"
slug: /cloud-sdk/services/backups/restore_cluster_backup
sidebar_label: "restore_cluster_backup()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Restores a cluster backup through a `POST` request to `/v2/clusters/{CLUSTER_ID}/backups/{BACKUP_ID}/restoreCluster`. | Cloud"
sidebar_position: 54
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# restore_cluster_backup()

Restores a cluster backup through a `POST` request to `/v2/clusters/{CLUSTER_ID}/backups/{BACKUP_ID}/restoreCluster`.

## Request syntax\{#request-syntax}

```python
restore_cluster_backup(
    cluster_id: str,
    backup_id: str,
    cluster_name: str,
    cu_size: int,
    project_id: str,
    description: str | None = None,
    collection_status: str | None = None,
    restore_version_policy: str | None = None,
    version: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/{CLUSTER_ID}/backups/{BACKUP_ID}/restoreCluster`

**PARAMETERS:**

- **cluster_id** (*str*) -

    **[REQUIRED]**

    Identifier of the cluster for the restore operation.
- **backup_id** (*str*) -

    **[REQUIRED]**

    Identifier of the backup to restore.
- **cluster_name** (*str*) -

    **[REQUIRED]**

    Name of the cluster for the restore operation.
- **cu_size** (*int*) -

    **[REQUIRED]**

    Compute unit (CU) size for the restore.
- **project_id** (*str*) -

    **[REQUIRED]**

    Zilliz Cloud project identifier.
- **description** (*str | None*) -

    Optional description associated with the resource.
- **collection_status** (*str | None*) -

    Status to apply to collections in the restored cluster; defaults to `RELEASE`.
- **restore_version_policy** (*str | None*) -

    Policy for selecting the Milvus version of the restored cluster: `LATEST` or `ORIGINAL`.
- **version** (*Mapping[str, Any] | None*) -

    Version selection or metadata for the restore.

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
    result = client.backups.restore_cluster_backup(
        cluster_id="in01-xxxxxxxxxxxxxxxxxxxx",
        backup_id="backup-xxxxxxxx",
        cluster_name="my-cluster",
        cu_size=8,
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
    )
```
