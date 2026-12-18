---
title: "get_model_usage() | Cloud"
slug: /cloud-sdk/services/models/gateway/get_model_usage
sidebar_label: "get_model_usage()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Read aggregated model gateway token and request usage for a project in a region (GET /v2/models/usage). | Cloud"
sidebar_position: 411
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_model_usage()

Read aggregated model gateway token and request usage for a project in a region (GET /v2/models/usage).

## Request syntax\{#request-syntax}

```python
get_model_usage(
    project_id: str | None = None,
    region_id: str | None = None,
    range: str | None = None,
    start_time: str | None = None,
    end_time: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/models/usage`

**PARAMETERS:**

- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **range** (*str | None*) -
- **start_time** (*str | None*) -
- **end_time** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
