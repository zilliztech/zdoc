---
title: "remove_project_region() | Cloud"
slug: /cloud-sdk/services/projects/remove_project_region
sidebar_label: "remove_project_region()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Remove Project Region (DELETE /v2/projects/\\{projectId\\}/regions/\\{regionId\\}). | Cloud"
sidebar_position: 141
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# remove_project_region()

Remove Project Region (DELETE /v2/projects/\{projectId\}/regions/\{regionId\}).

## Request syntax\{#request-syntax}

```python
remove_project_region(
    project_id: str,
    region_id: str,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `DELETE /v2/projects/{projectId}/regions/{regionId}`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**
- **region_id** (*str*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
