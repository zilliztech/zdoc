---
title: "restore_version() | Cloud"
slug: /cloud-sdk/services/notebooks/restore_version
sidebar_label: "restore_version()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Restore the current Notebook draft from a saved immutable HISTORY version. | Cloud"
sidebar_position: 255
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# restore_version()

Restore the current Notebook draft from a saved immutable HISTORY version.

## Request syntax\{#request-syntax}

```python
restore_version(
    notebook_id: str,
    version_id: str,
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
- **version_id** (*str*) -

    **[REQUIRED]**
- **expected_edit_seq** (*int | None*) -
- **request_id** (*str | None*) -
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
