---
title: "run_cells() | Cloud"
slug: /cloud-sdk/services/notebooks/run_cells
sidebar_label: "run_cells()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Submit a Notebook execution with optional runtime params and optionally poll to completion. | Cloud"
sidebar_position: 257
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# run_cells()

Submit a Notebook execution with optional runtime params and optionally poll to completion.

## Request syntax\{#request-syntax}

```python
run_cells(
    notebook_id: str,
    cell_ids: Sequence[str] | None = None,
    params: Mapping[str, str] | None = None,
    expected_edit_seq: int | None = None,
    request_id: str | None = None,
    poll_interval: float = 1,
    timeout: float | None = 300,
    wait: bool = True,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    request_timeout: float | tuple[float, float] | None = None,
) -> dict[str, Any]
```

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**
- **cell_ids** (*Sequence[str] | None*) -
- **params** (*Mapping[str, str] | None*) -
- **expected_edit_seq** (*int | None*) -
- **request_id** (*str | None*) -
- **wait** (*bool*) -
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **request_timeout** (*float | tuple[float, float] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*dict[str, Any]*
