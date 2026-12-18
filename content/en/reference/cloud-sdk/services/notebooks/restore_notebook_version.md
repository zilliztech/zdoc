---
title: "restore_notebook_version() | Cloud"
slug: /cloud-sdk/services/notebooks/restore_notebook_version
sidebar_label: "restore_notebook_version()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Restore the CURRENT draft cells and default environment binding from a saved HISTORY version (POST /v2/notebooks/\\{notebookId\\}/versions/\\{versionId\\}/restore). | Cloud"
sidebar_position: 254
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# restore_notebook_version()

Restore the CURRENT draft cells and default environment binding from a saved HISTORY version (POST /v2/notebooks/\{notebookId\}/versions/\{versionId\}/restore).

## Request syntax\{#request-syntax}

```python
restore_notebook_version(
    notebook_id: str,
    version_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    request_id: str | None = None,
    expected_edit_seq: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `POST /v2/notebooks/{notebookId}/versions/{versionId}/restore`

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**
- **version_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **request_id** (*str | None*) -
- **expected_edit_seq** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
