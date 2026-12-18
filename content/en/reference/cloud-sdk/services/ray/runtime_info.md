---
title: "runtime_info() | Cloud"
slug: /cloud-sdk/services/ray/runtime_info
sidebar_label: "runtime_info()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Read the active Ray cluster Python and Ray runtime versions in this region (`GET /v2/environments/ray-runtime`). | Cloud"
sidebar_position: 438
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# runtime_info()

Read the active Ray cluster Python and Ray runtime versions in this region (`GET /v2/environments/ray-runtime`).

## Request syntax\{#request-syntax}

```python
runtime_info(
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**PARAMETERS:**

- **project_id** (*str | None*) -
- **region_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
