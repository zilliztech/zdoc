---
title: "update_cell() | Cloud"
slug: /cloud-sdk/services/notebooks/update_cell
sidebar_label: "update_cell()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Update an existing cell's source (and optionally cellType or name) via PATCH. | Cloud"
sidebar_position: 264
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# update_cell()

Update an existing cell's source (and optionally cellType or name) via PATCH.

## Request syntax\{#request-syntax}

```python
update_cell(
    notebook_id: str,
    cell_id: str,
    code: str,
    cell_type: str | int | None = None,
    name: str | None = None,
    expected_content_version: int | None = None,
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
- **code** (*str*) -

    **[REQUIRED]**
- **cell_type** (*str | int | None*) -
- **name** (*str | None*) -
- **expected_content_version** (*int | None*) -
- **expected_edit_seq** (*int | None*) -
- **request_id** (*str | None*) -
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
