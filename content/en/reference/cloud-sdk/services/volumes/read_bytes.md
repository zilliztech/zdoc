---
title: "read_bytes() | Cloud"
slug: /cloud-sdk/services/volumes/read_bytes
sidebar_label: "read_bytes()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Download and return the full bytes of a volume object. | Cloud"
sidebar_position: 493
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# read_bytes()

Download and return the full bytes of a volume object.

## Request syntax\{#request-syntax}

```python
read_bytes(
    volume_name: str,
    relative_path: str | None = None,
    expire_seconds: int | None = None,
    timeout: float | tuple[float, float] | None = None,
) -> bytes
```

**PARAMETERS:**

- **volume_name** (*str*) -

    **[REQUIRED]**
- **relative_path** (*str | None*) -
- **expire_seconds** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*bytes*
