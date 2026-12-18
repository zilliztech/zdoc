---
title: "create_project() | Cloud"
slug: /cloud-sdk/services/projects/create_project
sidebar_label: "create_project()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create Project (POST /v2/projects). | Cloud"
sidebar_position: 136
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_project()

Create Project (POST /v2/projects).

## Request syntax\{#request-syntax}

```python
create_project(
    project_name: str,
    plan: str,
    description: str | None = None,
    region_ids: list[str] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/projects`

**PARAMETERS:**

- **project_name** (*str*) -

    **[REQUIRED]**
- **plan** (*str*) -

    **[REQUIRED]**
- **description** (*str | None*) -
- **region_ids** (*list[str] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
