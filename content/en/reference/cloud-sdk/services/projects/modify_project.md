---
title: "modify_project() | Cloud"
slug: /cloud-sdk/services/projects/modify_project
sidebar_label: "modify_project()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Update Project (PATCH /v2/projects/\\{projectId\\}). | Cloud"
sidebar_position: 140
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# modify_project()

Update Project (PATCH /v2/projects/\{projectId\}).

## Request syntax\{#request-syntax}

```python
modify_project(
    project_id: str,
    org_id: str | None = None,
    project_name: str | None = None,
    description: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `PATCH /v2/projects/{projectId}`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**
- **org_id** (*str | None*) -
- **project_name** (*str | None*) -
- **description** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
