---
title: "move_cell() | Cloud"
slug: /cloud-sdk/services/notebooks/move_cell
sidebar_label: "move_cell()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Move an existing cell to a 1-based position within a Notebook via PATCH. | Cloud"
sidebar_position: 247
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# move_cell()

Move an existing cell to a 1-based position within a Notebook via PATCH.

## Request syntax\{#request-syntax}

```python
move_cell(
    notebook_id: str,
    cell_id: str,
    position: int,
    expected_edit_seq: int | None = None,
    request_id: str | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_headers: Mapping[str, str] | None = None,
    timeout: float | tuple[float, float] | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**
- **cell_id** (*str*) -

    **[REQUIRED]**
- **position** (*int*) -

    **[REQUIRED]**
- **expected_edit_seq** (*int | None*) -
- **request_id** (*str | None*) -
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
