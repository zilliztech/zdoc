---
title: "export_backup() | Cloud"
slug: /cloud-sdk/services/backups/export_backup
sidebar_label: "export_backup()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Export Backup Files (POST /v2/clusters/\\{CLUSTER_ID\\}/backups/\\{BACKUP_ID\\}/export). | Cloud"
sidebar_position: 50
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# export_backup()

Export Backup Files (POST /v2/clusters/\{CLUSTER_ID\}/backups/\{BACKUP_ID\}/export).

## Request syntax\{#request-syntax}

```python
export_backup(
    cluster_id: str,
    backup_id: str,
    integration_id: str | None = None,
    directory: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/{CLUSTER_ID}/backups/{BACKUP_ID}/export`

**PARAMETERS:**

- **cluster_id** (*str*) -

    **[REQUIRED]**
- **backup_id** (*str*) -

    **[REQUIRED]**
- **integration_id** (*str | None*) -
- **directory** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
