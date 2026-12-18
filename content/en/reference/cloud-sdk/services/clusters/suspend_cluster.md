---
title: "suspend_cluster() | Cloud"
slug: /cloud-sdk/services/clusters/suspend_cluster
sidebar_label: "suspend_cluster()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Suspend Cluster (POST /v2/clusters/\\{CLUSTER_ID\\}/suspend). | Cloud"
sidebar_position: 90
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# suspend_cluster()

Suspend Cluster (POST /v2/clusters/\{CLUSTER_ID\}/suspend).

## Request syntax\{#request-syntax}

```python
suspend_cluster(
    cluster_id: str,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/{CLUSTER_ID}/suspend`

**PARAMETERS:**

- **cluster_id** (*str*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
