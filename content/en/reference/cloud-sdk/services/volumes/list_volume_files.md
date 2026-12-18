---
title: "list_volume_files() | Cloud"
slug: /cloud-sdk/services/volumes/list_volume_files
sidebar_label: "list_volume_files()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List Volume Files (GET /v2/volumes/\\{VOLUME_NAME\\}/files). | Cloud"
sidebar_position: 488
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_volume_files()

List Volume Files (GET /v2/volumes/\{VOLUME_NAME\}/files).

## Request syntax\{#request-syntax}

```python
list_volume_files(
    volume_name: str,
    prefix: str | None = None,
    continuation_token: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/volumes/{VOLUME_NAME}/files`

**PARAMETERS:**

- **volume_name** (*str*) -

    **[REQUIRED]**
- **prefix** (*str | None*) -
- **continuation_token** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
