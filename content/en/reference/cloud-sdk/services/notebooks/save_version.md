---
title: "save_version() | Cloud"
slug: /cloud-sdk/services/notebooks/save_version
sidebar_label: "save_version()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Save the current Notebook draft as an immutable HISTORY version. | Cloud"
sidebar_position: 259
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# save_version()

Save the current Notebook draft as an immutable HISTORY version.

## Request syntax\{#request-syntax}

```python
save_version(
    notebook_id: str,
    description: str | None = None,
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
- **description** (*str | None*) -
- **expected_edit_seq** (*int | None*) -
- **request_id** (*str | None*) -
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
