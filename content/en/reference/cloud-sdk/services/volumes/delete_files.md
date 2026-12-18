---
title: "delete_files() | Cloud"
slug: /cloud-sdk/services/volumes/delete_files
sidebar_label: "delete_files()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Synchronously delete a file or directory prefix inside a managed volume. | Cloud"
sidebar_position: 479
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# delete_files()

Synchronously delete a file or directory prefix inside a managed volume.

Accepts explicit args or a ``volume://<volume_name>/<path>`` URI. For very large directories
where the server hits its per-request time budget and returns ``truncated=True``, repeats the
synchronous batch delete call until all objects under the prefix are removed.

## Request syntax\{#request-syntax}

```python
delete_files(
    volume_name: str,
    prefix: str | None = None,
    dir: bool = False,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> dict[str, Any]
```

**PARAMETERS:**

- **volume_name** (*str*) -

    **[REQUIRED]**
- **prefix** (*str | None*) -
- **dir** (*bool*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*dict[str, Any]*
