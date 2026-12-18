---
title: "create_notebook() | Cloud"
slug: /cloud-sdk/services/notebooks/create_notebook
sidebar_label: "create_notebook()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create a Notebook (POST /v2/notebooks). | Cloud"
sidebar_position: 179
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_notebook()

Create a Notebook (POST /v2/notebooks).

## Request syntax\{#request-syntax}

```python
create_notebook(
    project_id: str | None = None,
    region_id: str | None = None,
    request_id: str | None = None,
    name: str | None = None,
    cells: list[Mapping[str, Any]] | None = None,
    folder_id: str | None = None,
    compute_spec_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `POST /v2/notebooks`

**PARAMETERS:**

- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **request_id** (*str | None*) -
- **name** (*str | None*) -
- **cells** (*list[Mapping[str, Any]] | None*) -
- **folder_id** (*str | None*) -
- **compute_spec_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
