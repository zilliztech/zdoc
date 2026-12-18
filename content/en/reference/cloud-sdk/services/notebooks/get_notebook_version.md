---
title: "get_notebook_version() | Cloud"
slug: /cloud-sdk/services/notebooks/get_notebook_version
sidebar_label: "get_notebook_version()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Read a saved HISTORY version with its cells, locked environment and discovered parameters (GET /v2/notebooks/\\{notebookId\\}/versions/\\{versionId\\}). | Cloud"
sidebar_position: 200
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_notebook_version()

Read a saved HISTORY version with its cells, locked environment and discovered parameters (GET /v2/notebooks/\{notebookId\}/versions/\{versionId\}).

## Request syntax\{#request-syntax}

```python
get_notebook_version(
    notebook_id: str,
    version_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/notebooks/{notebookId}/versions/{versionId}`

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**
- **version_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
