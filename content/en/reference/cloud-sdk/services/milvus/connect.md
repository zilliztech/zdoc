---
title: "connect() | Cloud"
slug: /cloud-sdk/services/milvus/connect
sidebar_label: "connect()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create a native pymilvus.MilvusClient for an online cluster, in07 query cluster, or project Kite. | Cloud"
sidebar_position: 306
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# connect()

Create a native pymilvus.MilvusClient for an online cluster, in07 query cluster, or project Kite.

When ``token`` is omitted, installs a per-RPC gRPC ``ClientInterceptor`` that refreshes the active
API key on every outbound RPC (preventing 30-minute sandbox credential expiration).

## Request syntax\{#request-syntax}

```python
connect(
    cluster_id: str | None = None,
    db_name: str = '',
    timeout: float | None = None,
    token: str | None = None,
    on_demand: bool | None = None,
    **kwargs,
) -> MilvusClient
```

**PARAMETERS:**

- **cluster_id** (*str | None*) -
- **db_name** (*str*) -
- **token** (*str | None*) -
- **on_demand** (*bool | None*) -
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*MilvusClient*
