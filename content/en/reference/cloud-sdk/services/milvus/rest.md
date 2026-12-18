---
title: "rest() | Cloud"
slug: /cloud-sdk/services/milvus/rest
sidebar_label: "rest()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Return a zero-pymilvus Milvus v2 REST client bound to a cluster, endpoint, or project Kite. | Cloud"
sidebar_position: 307
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# rest()

Return a zero-pymilvus Milvus v2 REST client bound to a cluster, endpoint, or project Kite.

## Request syntax\{#request-syntax}

```python
rest(
    cluster_id: str | None = None,
    endpoint: str | None = None,
    db_name: str = '',
    token: str | None = None,
    timeout: float | tuple[float, float] | None = None,
    on_demand: bool | None = None,
    allow_custom_endpoint: bool = False,
) -> MilvusRestClient
```

**PARAMETERS:**

- **cluster_id** (*str | None*) -
- **endpoint** (*str | None*) -
- **db_name** (*str*) -
- **token** (*str | None*) -
- **on_demand** (*bool | None*) -
- **allow_custom_endpoint** (*bool*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*MilvusRestClient*
