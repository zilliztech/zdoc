---
title: "delete_volume_files() | Cloud"
slug: /cloud-sdk/services/volumes/delete_volume_files
sidebar_label: "delete_volume_files()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Delete Volume Files (DELETE /v2/volumes/\\{VOLUME_NAME\\}/files). | Cloud"
sidebar_position: 481
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# delete_volume_files()

Delete Volume Files (DELETE /v2/volumes/\{VOLUME_NAME\}/files).

## Request syntax\{#request-syntax}

```python
delete_volume_files(
    volume_name: str,
    prefix: str,
    dir: bool,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `DELETE /v2/volumes/{VOLUME_NAME}/files`

**PARAMETERS:**

- **volume_name** (*str*) -

    **[REQUIRED]**
- **prefix** (*str*) -

    **[REQUIRED]**
- **dir** (*bool*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
