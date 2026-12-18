---
title: "clone() | Cloud"
slug: /cloud-sdk/services/notebooks/clone
sidebar_label: "clone()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Clone an existing Notebook's cells, compute spec, and default environment into a new Notebook. | Cloud"
sidebar_position: 177
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# clone()

Clone an existing Notebook's cells, compute spec, and default environment into a new Notebook.

Omit ``folder_id`` (and leave ``to_root=False``) to keep the source Notebook's folder.
Pass ``to_root=True`` (or ``folder_id=""``) to clone into the project root.

## Request syntax\{#request-syntax}

```python
clone(
    notebook_id: str,
    name: str,
    folder_id: str | None = None,
    to_root: bool = False,
    version_id: str | None = None,
    request_id: str | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    timeout: float | tuple[float, float] | None = None,
) -> dict[str, Any]
```

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**
- **name** (*str*) -

    **[REQUIRED]**
- **folder_id** (*str | None*) -
- **to_root** (*bool*) -
- **version_id** (*str | None*) -
- **request_id** (*str | None*) -
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*dict[str, Any]*
