---
title: "update_project_plan() | Cloud"
slug: /cloud-sdk/services/projects/update_project_plan
sidebar_label: "update_project_plan()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Upgrade Project (PATCH /v2/projects/\\{projectId\\}/plan). | Cloud"
sidebar_position: 142
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# update_project_plan()

Upgrade Project (PATCH /v2/projects/\{projectId\}/plan).

## Request syntax\{#request-syntax}

```python
update_project_plan(
    project_id: str,
    plan: str,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `PATCH /v2/projects/{projectId}/plan`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**
- **plan** (*str*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
