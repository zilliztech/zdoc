---
title: "set_backup_policy() | Cloud"
slug: /cloud-sdk/services/backups/set_backup_policy
sidebar_label: "set_backup_policy()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Set Backup Policy (POST /v2/clusters/\\{CLUSTER_ID\\}/backups/policy). | Cloud"
sidebar_position: 56
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# set_backup_policy()

Set Backup Policy (POST /v2/clusters/\{CLUSTER_ID\}/backups/policy).

## Request syntax\{#request-syntax}

```python
set_backup_policy(
    cluster_id: str,
    enabled: bool,
    frequency: str | None = None,
    start_time: str | None = None,
    retention_days: int | None = None,
    cross_region_copies: list[Mapping[str, Any]] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/{CLUSTER_ID}/backups/policy`

**PARAMETERS:**

- **cluster_id** (*str*) -

    **[REQUIRED]**
- **enabled** (*bool*) -

    **[REQUIRED]**
- **frequency** (*str | None*) -
- **start_time** (*str | None*) -
- **retention_days** (*int | None*) -
- **cross_region_copies** (*list[Mapping[str, Any]] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
