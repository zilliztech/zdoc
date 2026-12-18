---
title: "patch_notebook() | Cloud"
slug: /cloud-sdk/services/notebooks/patch_notebook
sidebar_label: "patch_notebook()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Apply Notebook cell edits with optimistic concurrency (PATCH /v2/notebooks/\\{notebookId\\}). | Cloud"
sidebar_position: 250
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# patch_notebook()

Apply Notebook cell edits with optimistic concurrency (PATCH /v2/notebooks/\{notebookId\}).

## Request syntax\{#request-syntax}

```python
patch_notebook(
    notebook_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    request_id: str | None = None,
    expected_edit_seq: int | None = None,
    operations: list[Mapping[str, Any]] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `PATCH /v2/notebooks/{notebookId}`

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **request_id** (*str | None*) -
- **expected_edit_seq** (*int | None*) -
- **operations** (*list[Mapping[str, Any]] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
