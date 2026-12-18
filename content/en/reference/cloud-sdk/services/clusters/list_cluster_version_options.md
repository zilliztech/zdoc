---
title: "list_cluster_version_options() | Cloud"
slug: /cloud-sdk/services/clusters/list_cluster_version_options
sidebar_label: "list_cluster_version_options()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List Cluster Version Options (GET /v2/clusters/versions). | Cloud"
sidebar_position: 79
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_cluster_version_options()

List Cluster Version Options (GET /v2/clusters/versions).

## Request syntax\{#request-syntax}

```python
list_cluster_version_options(
    region_id: str | None = None,
    backup_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/clusters/versions`

**PARAMETERS:**

- **region_id** (*str | None*) -
- **backup_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
