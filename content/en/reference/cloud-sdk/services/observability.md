---
title: "observability | Cloud"
slug: /cloud-sdk/services/observability
sidebar_label: "observability"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Generated region control-plane operations for observability. | Cloud"
sidebar_position: 19
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# observability

Generated region control-plane operations for observability.

## Client\{#client}
- Client: `GeneratedObservabilityClient` — `client.observability`
- Region control plane

Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter tables.

## Methods\{#methods}

### `export_observability_metrics`\{#observability-export_observability_metrics}

Scrape low-cardinality production compute metrics in OpenMetrics 1.0 format (GET /v2/observability/metrics/export).

RESTful API operation: `GET /v2/observability/metrics/export`

```python
export_observability_metrics(project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `get_observability_usage`\{#observability-get_observability_usage}

Read aggregated CU usage and top Pipelines for a project and region (GET /v2/observability/usage).

RESTful API operation: `GET /v2/observability/usage`

```python
get_observability_usage(project_id: str | None = None, region_id: str | None = None, window_hours: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `window_hours` | `int \| None` |  | `None` |
