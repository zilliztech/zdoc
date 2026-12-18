---
title: "restore_snapshot() | Cloud"
slug: /cloud-sdk/services/milvus/restore_snapshot
sidebar_label: "restore_snapshot()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Restore a collection snapshot and optionally wait until the restore job completes. | Cloud"
sidebar_position: 309
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# restore_snapshot()

Restore a collection snapshot and optionally wait until the restore job completes.

## Request syntax\{#request-syntax}

```python
restore_snapshot(
    source_collection_name: str,
    target_collection_name: str,
    snapshot_name: str,
    cluster_id: str | None = None,
    endpoint: str | None = None,
    db_name: str = '',
    source_db_name: str | None = None,
    target_db_name: str | None = None,
    wait: bool = True,
    poll_interval: float = 2,
    timeout: float | None = 600,
    token: str | None = None,
    on_demand: bool | None = None,
    allow_custom_endpoint: bool = False,
    extra_body: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, str] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    request_timeout: float | tuple[float, float] | None = None,
) -> dict[str, Any]
```

**PARAMETERS:**

- **source_collection_name** (*str*) -

    **[REQUIRED]**
- **target_collection_name** (*str*) -

    **[REQUIRED]**
- **snapshot_name** (*str*) -

    **[REQUIRED]**
- **cluster_id** (*str | None*) -
- **endpoint** (*str | None*) -
- **db_name** (*str*) -
- **source_db_name** (*str | None*) -
- **target_db_name** (*str | None*) -
- **wait** (*bool*) -
- **token** (*str | None*) -
- **on_demand** (*bool | None*) -
- **allow_custom_endpoint** (*bool*) -
- **request_timeout** (*float | tuple[float, float] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*dict[str, Any]*
