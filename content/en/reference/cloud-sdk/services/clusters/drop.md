---
title: "drop() | Cloud"
slug: /cloud-sdk/services/clusters/drop
sidebar_label: "drop()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Drop Cluster (DELETE /v2/clusters/\\{CLUSTER_ID\\}/drop). | Cloud"
sidebar_position: 75
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# drop()

Drop Cluster (DELETE /v2/clusters/\{CLUSTER_ID\}/drop).

## Request syntax\{#request-syntax}

```python
drop(
    cluster_id: str,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `DELETE /v2/clusters/{CLUSTER_ID}/drop`

**PARAMETERS:**

- **cluster_id** (*str*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
