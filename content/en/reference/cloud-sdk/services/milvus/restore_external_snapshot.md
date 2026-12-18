---
title: "restore_external_snapshot() | Cloud"
slug: /cloud-sdk/services/milvus/restore_external_snapshot
sidebar_label: "restore_external_snapshot()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Restore an external snapshot (e.g. from ray-milvus) into a new collection and optionally wait. | Cloud"
sidebar_position: 308
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# restore_external_snapshot()

Restore an external snapshot (e.g. from ray-milvus) into a new collection and optionally wait.

## Request syntax\{#request-syntax}

```python
restore_external_snapshot(
    target_collection_name: str,
    snapshot_metadata_uri: str,
    cluster_id: str | None = None,
    endpoint: str | None = None,
    db_name: str = '',
    external_spec: str | Mapping[str, Any] | None = None,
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

- **target_collection_name** (*str*) -

    **[REQUIRED]**
- **snapshot_metadata_uri** (*str*) -

    **[REQUIRED]**
- **cluster_id** (*str | None*) -
- **endpoint** (*str | None*) -
- **db_name** (*str*) -
- **external_spec** (*str | Mapping[str, Any] | None*) -
- **wait** (*bool*) -
- **token** (*str | None*) -
- **on_demand** (*bool | None*) -
- **allow_custom_endpoint** (*bool*) -
- **request_timeout** (*float | tuple[float, float] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*dict[str, Any]*
