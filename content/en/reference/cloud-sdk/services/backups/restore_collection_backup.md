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
description: "Restore Collection Backup (POST /v2/clusters/\\{CLUSTER_ID\\}/backups/\\{BACKUP_ID\\}/restoreCollection). | Cloud"
sidebar_position: 55
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# restore_collection_backup()

Restore Collection Backup (POST /v2/clusters/\{CLUSTER_ID\}/backups/\{BACKUP_ID\}/restoreCollection).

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
- **backup_id** (*str*) -

    **[REQUIRED]**
- **dest_cluster_id** (*str*) -

    **[REQUIRED]**
- **db_collections** (*list[Mapping[str, Any]] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
