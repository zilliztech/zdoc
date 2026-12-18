---
title: "get_observability_usage() | Cloud"
slug: /cloud-sdk/services/observability/get_observability_usage
sidebar_label: "get_observability_usage()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Read aggregated CU usage and top Pipelines for a project and region (GET /v2/observability/usage). | Cloud"
sidebar_position: 269
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_observability_usage()

Read aggregated CU usage and top Pipelines for a project and region (GET /v2/observability/usage).

## Request syntax\{#request-syntax}

```python
get_observability_usage(
    project_id: str | None = None,
    region_id: str | None = None,
    window_hours: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/observability/usage`

**PARAMETERS:**

- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **window_hours** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
