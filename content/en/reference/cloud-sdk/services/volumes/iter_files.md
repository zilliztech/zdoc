---
title: "iter_files() | Cloud"
slug: /cloud-sdk/services/volumes/iter_files
sidebar_label: "iter_files()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Iterate file and directory items across pages in a volume (optionally expanding directories recursively). | Cloud"
sidebar_position: 485
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_files()

Iterate file and directory items across pages in a volume (optionally expanding directories recursively).

## Request syntax\{#request-syntax}

```python
iter_files(
    volume_name: str,
    prefix: str | None = None,
    recursive: bool = False,
    max_pages: int = 1000,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    timeout: float | tuple[float, float] | None = None,
) -> Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **volume_name** (*str*) -

    **[REQUIRED]**
- **prefix** (*str | None*) -
- **recursive** (*bool*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Iterator[dict[str, Any]]*
