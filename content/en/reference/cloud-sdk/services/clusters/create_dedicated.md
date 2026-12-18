---
title: "create_dedicated() | Cloud"
slug: /cloud-sdk/services/clusters/create_dedicated
sidebar_label: "create_dedicated()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create Dedicated Cluster (POST /v2/clusters/createDedicated). | Cloud"
sidebar_position: 69
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_dedicated()

Create Dedicated Cluster (POST /v2/clusters/createDedicated).

## Request syntax\{#request-syntax}

```python
create_dedicated(
    cluster_name: str,
    project_id: str,
    cu_type: str,
    region_id: str | None = None,
    description: str | None = None,
    plan: str | None = None,
    cu_size: int | None = None,
    replica: int | None = None,
    autoscaling: Mapping[str, Any] | None = None,
    labels: Mapping[str, Any] | None = None,
    bucket_info: Mapping[str, Any] | None = None,
    key_identifier: str | None = None,
    version: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/createDedicated`

**PARAMETERS:**

- **cluster_name** (*str*) -

    **[REQUIRED]**
- **project_id** (*str*) -

    **[REQUIRED]**
- **cu_type** (*str*) -

    **[REQUIRED]**
- **region_id** (*str | None*) -
- **description** (*str | None*) -
- **plan** (*str | None*) -
- **cu_size** (*int | None*) -
- **replica** (*int | None*) -
- **autoscaling** (*Mapping[str, Any] | None*) -
- **labels** (*Mapping[str, Any] | None*) -
- **bucket_info** (*Mapping[str, Any] | None*) -
- **key_identifier** (*str | None*) -
- **version** (*Mapping[str, Any] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
