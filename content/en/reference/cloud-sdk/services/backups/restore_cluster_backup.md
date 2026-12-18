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
description: "Restore Cluster Backup (POST /v2/clusters/\\{CLUSTER_ID\\}/backups/\\{BACKUP_ID\\}/restoreCluster). | Cloud"
sidebar_position: 54
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# restore_cluster_backup()

Restore Cluster Backup (POST /v2/clusters/\{CLUSTER_ID\}/backups/\{BACKUP_ID\}/restoreCluster).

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
- **backup_id** (*str*) -

    **[REQUIRED]**
- **cluster_name** (*str*) -

    **[REQUIRED]**
- **cu_size** (*int*) -

    **[REQUIRED]**
- **project_id** (*str*) -

    **[REQUIRED]**
- **description** (*str | None*) -
- **collection_status** (*str | None*) -
- **restore_version_policy** (*str | None*) -
- **version** (*Mapping[str, Any] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
