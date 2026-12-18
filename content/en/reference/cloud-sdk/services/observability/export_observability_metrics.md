---
title: "export_observability_metrics() | Cloud"
slug: /cloud-sdk/services/observability/export_observability_metrics
sidebar_label: "export_observability_metrics()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Scrape low-cardinality production compute metrics in OpenMetrics 1.0 format (GET /v2/observability/metrics/export). | Cloud"
sidebar_position: 268
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# export_observability_metrics()

Scrape low-cardinality production compute metrics in OpenMetrics 1.0 format (GET /v2/observability/metrics/export).

## Request syntax\{#request-syntax}

```python
export_observability_metrics(
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/observability/metrics/export`

**PARAMETERS:**

- **project_id** (*str | None*) -
- **region_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
