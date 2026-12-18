---
title: "modify_replica() | Cloud"
slug: /cloud-sdk/services/clusters/modify_replica
sidebar_label: "modify_replica()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Modify Cluster Replica (POST /v2/clusters/\\{CLUSTER_ID\\}/modifyReplica). | Cloud"
sidebar_position: 85
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# modify_replica()

Modify Cluster Replica (POST /v2/clusters/\{CLUSTER_ID\}/modifyReplica).

## Request syntax\{#request-syntax}

```python
modify_replica(
    cluster_id: str,
    replica: int | None = None,
    autoscaling: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/{CLUSTER_ID}/modifyReplica`

**PARAMETERS:**

- **cluster_id** (*str*) -

    **[REQUIRED]**
- **replica** (*int | None*) -
- **autoscaling** (*Mapping[str, Any] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
