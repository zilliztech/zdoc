---
title: "arrow_fs() | Cloud"
slug: /cloud-sdk/services/volumes/arrow_fs
sidebar_label: "arrow_fs()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Return a PyArrow FileSystem backed by this Volume (for Ray Data, PyArrow, and Parquet). | Cloud"
sidebar_position: 477
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# arrow_fs()

Return a PyArrow FileSystem backed by this Volume (for Ray Data, PyArrow, and Parquet).

## Request syntax\{#request-syntax}

```python
arrow_fs(
    volume_name: str,
    prefix: str = '',
    expire_seconds: int | None = None,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**PARAMETERS:**

- **volume_name** (*str*) -

    **[REQUIRED]**
- **prefix** (*str*) -
- **expire_seconds** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
