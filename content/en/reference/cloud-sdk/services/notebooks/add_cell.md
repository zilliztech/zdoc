---
title: "add_cell() | Cloud"
slug: /cloud-sdk/services/notebooks/add_cell
sidebar_label: "add_cell()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Insert a single cell into a Notebook via PATCH and return the created cellId (1-based position). | Cloud"
sidebar_position: 175
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# add_cell()

Insert a single cell into a Notebook via PATCH and return the created cellId (1-based position).

## Request syntax\{#request-syntax}

```python
add_cell(
    notebook_id: str,
    code: str,
    cell_type: str | int = 'code',
    name: str | None = None,
    position: int | None = None,
    expected_edit_seq: int | None = None,
    request_id: str | None = None,
    cell_id: str | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_headers: Mapping[str, str] | None = None,
    timeout: float | tuple[float, float] | None = None,
    **kwargs,
) -> str
```

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**
- **code** (*str*) -

    **[REQUIRED]**
- **cell_type** (*str | int*) -
- **name** (*str | None*) -
- **position** (*int | None*) -
- **expected_edit_seq** (*int | None*) -
- **request_id** (*str | None*) -
- **cell_id** (*str | None*) -
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*str*
