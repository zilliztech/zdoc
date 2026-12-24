---
title: "restore_collection_backup() | Cloud"
slug: /cloud-sdk/services/backups/restore_collection_backup
sidebar_label: "restore_collection_backup()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Restore a collection from a backup (POST /v2/clusters/\\{CLUSTER_ID\\}/backups/\\{BACKUP_ID\\}/restoreCollection). | Cloud"
sidebar_position: 55
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# restore_collection_backup()

Restore a collection from a backup (POST /v2/clusters/\{CLUSTER_ID\}/backups/\{BACKUP_ID\}/restoreCollection).

## Request syntax\{#request-syntax}

```python
restore_collection_backup(
    cluster_id: str,
    backup_id: str,
    dest_cluster_id: str,
    db_collections: list[Mapping[str, Any]] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/{CLUSTER_ID}/backups/{BACKUP_ID}/restoreCollection`

**PARAMETERS:**

- **cluster_id** (*str*) -

    **[REQUIRED]**

    The ID of the cluster.
- **backup_id** (*str*) -

    **[REQUIRED]**

    The ID of the backup to restore.
- **dest_cluster_id** (*str*) -

    **[REQUIRED]**

    The ID of the destination cluster into which the collection is restored.
- **db_collections** (*list[Mapping[str, Any]] | None*) -

    The databases and collections to include in the backup or restore.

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
    result = client.backups.restore_collection_backup(
        cluster_id="in01-xxxxxxxxxxxxxxxxxxxx",
        backup_id="backup-xxxxxxxx",
        dest_cluster_id="in01-yyyyyyyyyyyyyyyyyyyy",
        db_collections=[{"dbName": "default", "collectionNames": ["my_collection"]}],
    )
```
