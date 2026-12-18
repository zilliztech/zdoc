---
title: "patch_properties() | Cloud"
slug: /cloud-sdk/services/clusters/patch_properties
sidebar_label: "patch_properties()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Update Dedicated Cluster (PATCH /v2/clusters/\\{CLUSTER_ID\\}). | Cloud"
sidebar_position: 86
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# patch_properties()

Update Dedicated Cluster (PATCH /v2/clusters/\{CLUSTER_ID\}).

## Request syntax\{#request-syntax}

```python
patch_properties(
    cluster_id: str,
    org_id: str | None = None,
    cluster_name: str | None = None,
    description: str | None = None,
    public_address_enabled: bool | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `PATCH /v2/clusters/{CLUSTER_ID}`

**PARAMETERS:**

- **cluster_id** (*str*) -

    **[REQUIRED]**
- **org_id** (*str | None*) -
- **cluster_name** (*str | None*) -
- **description** (*str | None*) -
- **public_address_enabled** (*bool | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
