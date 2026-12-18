---
title: "list_files() | Cloud"
slug: /cloud-sdk/services/volumes/list_files
sidebar_label: "list_files()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List one page of files and directories in a volume (accepts explicit args or ``volume://`` URI). | Cloud"
sidebar_position: 487
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_files()

List one page of files and directories in a volume (accepts explicit args or ``volume://`` URI).

## Request syntax\{#request-syntax}

```python
list_files(
    volume_name: str,
    prefix: str | None = None,
    continuation_token: str | None = None,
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
- **continuation_token** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**ITERATION:** `iter_files(...)` walks every page of this operation — see [`iter_files()`](./iter_files.md).

**RETURN TYPE:**

*dict[str, Any]*
