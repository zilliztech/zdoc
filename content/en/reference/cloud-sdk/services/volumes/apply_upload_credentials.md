---
title: "apply_upload_credentials() | Cloud"
slug: /cloud-sdk/services/volumes/apply_upload_credentials
sidebar_label: "apply_upload_credentials()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Request temporary object-storage upload credentials via POST /v2/volumes/apply. | Cloud"
sidebar_position: 475
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# apply_upload_credentials()

Request temporary object-storage upload credentials via POST /v2/volumes/apply.

## Request syntax\{#request-syntax}

```python
apply_upload_credentials(
    volume_name: str | None = None,
    path: str | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    cluster_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> dict[str, Any]
```

**PARAMETERS:**

- **volume_name** (*str | None*) -
- **path** (*str | None*) -
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **cluster_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*dict[str, Any]*
