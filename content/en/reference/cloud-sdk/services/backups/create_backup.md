---
title: "create_backup() | Cloud"
slug: /cloud-sdk/services/backups/create_backup
sidebar_label: "create_backup()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create backup (POST /v2/clusters/\\{CLUSTER_ID\\}/backups/create). | Cloud"
sidebar_position: 47
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_backup()

Create backup (POST /v2/clusters/\{CLUSTER_ID\}/backups/create).

## Request syntax\{#request-syntax}

```python
create_backup(
    cluster_id: str,
    backup_type: str,
    db_collections: list[Mapping[str, Any]] | None = None,
    cross_region_copies: list[Mapping[str, Any]] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/{CLUSTER_ID}/backups/create`

**PARAMETERS:**

- **cluster_id** (*str*) -

    **[REQUIRED]**
- **backup_type** (*str*) -

    **[REQUIRED]**
- **db_collections** (*list[Mapping[str, Any]] | None*) -
- **cross_region_copies** (*list[Mapping[str, Any]] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
