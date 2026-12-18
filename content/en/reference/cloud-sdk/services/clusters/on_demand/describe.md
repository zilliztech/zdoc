---
title: "describe() | Cloud"
slug: /cloud-sdk/services/clusters/on_demand/describe
sidebar_label: "describe()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Describe On-Demand Compute (GET /v2/on-demand-compute). | Cloud"
sidebar_position: 92
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# describe()

Describe On-Demand Compute (GET /v2/on-demand-compute).

## Request syntax\{#request-syntax}

```python
describe(
    project_id: str,
    region_id: str,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/on-demand-compute`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**
- **region_id** (*str*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
