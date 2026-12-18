---
title: "get_read_url() | Cloud"
slug: /cloud-sdk/services/volumes/get_read_url
sidebar_label: "get_read_url()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Request a presigned read URL string for an object in a volume. | Cloud"
sidebar_position: 484
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_read_url()

Request a presigned read URL string for an object in a volume.

## Request syntax\{#request-syntax}

```python
get_read_url(
    volume_name: str,
    relative_path: str | None = None,
    expire_seconds: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    timeout: float | tuple[float, float] | None = None,
) -> str
```

**PARAMETERS:**

- **volume_name** (*str*) -

    **[REQUIRED]**
- **relative_path** (*str | None*) -
- **expire_seconds** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*str*
