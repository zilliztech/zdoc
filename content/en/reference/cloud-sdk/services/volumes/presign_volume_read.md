---
title: "presign_volume_read() | Cloud"
slug: /cloud-sdk/services/volumes/presign_volume_read
sidebar_label: "presign_volume_read()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Presign a Volume File for Download (POST /v2/volumes/presignRead). | Cloud"
sidebar_position: 492
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# presign_volume_read()

Presign a Volume File for Download (POST /v2/volumes/presignRead).

## Request syntax\{#request-syntax}

```python
presign_volume_read(
    volume_name: str,
    relative_path: str,
    expire_seconds: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/volumes/presignRead`

**PARAMETERS:**

- **volume_name** (*str*) -

    **[REQUIRED]**
- **relative_path** (*str*) -

    **[REQUIRED]**
- **expire_seconds** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
