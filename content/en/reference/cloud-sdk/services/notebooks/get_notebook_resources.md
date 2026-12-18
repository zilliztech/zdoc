---
title: "get_notebook_resources() | Cloud"
slug: /cloud-sdk/services/notebooks/get_notebook_resources
sidebar_label: "get_notebook_resources()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Read live sandbox compute resources and runtime status for a Notebook (GET /v2/notebooks/\\{notebookId\\}/resources). | Cloud"
sidebar_position: 199
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_notebook_resources()

Read live sandbox compute resources and runtime status for a Notebook (GET /v2/notebooks/\{notebookId\}/resources).

## Request syntax\{#request-syntax}

```python
get_notebook_resources(
    notebook_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    sample: bool | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/notebooks/{notebookId}/resources`

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **sample** (*bool | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
