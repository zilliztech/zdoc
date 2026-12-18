---
title: "replace_cluster_labels() | Cloud"
slug: /cloud-sdk/services/clusters/replace_cluster_labels
sidebar_label: "replace_cluster_labels()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Replace Cluster Labels (PUT /v2/clusters/\\{CLUSTER_ID\\}/labels). | Cloud"
sidebar_position: 88
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# replace_cluster_labels()

Replace Cluster Labels (PUT /v2/clusters/\{CLUSTER_ID\}/labels).

## Request syntax\{#request-syntax}

```python
replace_cluster_labels(
    cluster_id: str,
    labels: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `PUT /v2/clusters/{CLUSTER_ID}/labels`

**PARAMETERS:**

- **cluster_id** (*str*) -

    **[REQUIRED]**
- **labels** (*Mapping[str, Any] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
