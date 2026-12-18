---
title: "presign_read() | Cloud"
slug: /cloud-sdk/services/volumes/presign_read
sidebar_label: "presign_read()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Request a presigned read URL for a Volume file or ``volume://`` URI and return a PresignedReadObject. | Cloud"
sidebar_position: 491
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# presign_read()

Request a presigned read URL for a Volume file or ``volume://`` URI and return a PresignedReadObject.

## Request syntax\{#request-syntax}

```python
presign_read(
    volume_name: str,
    relative_path: str | None = None,
    expire_seconds: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    timeout: float | tuple[float, float] | None = None,
) -> PresignedReadObject
```

**PARAMETERS:**

- **volume_name** (*str*) -

    **[REQUIRED]**
- **relative_path** (*str | None*) -
- **expire_seconds** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*PresignedReadObject*
