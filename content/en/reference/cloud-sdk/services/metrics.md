---
title: "metrics | Cloud"
slug: /cloud-sdk/services/metrics
sidebar_label: "metrics"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Generated global control-plane operations for metrics. | Cloud"
sidebar_position: 11
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# metrics

Generated global control-plane operations for metrics.

## Client\{#client}
- Client: `GeneratedMetricsClient` — `client.metrics`
- Global control plane

Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter tables.

## Methods\{#methods}

### `query_metric`\{#metrics-query_metric}

Query Cluster Metrics (POST /v2/clusters/\{CLUSTER_ID\}/metrics/query).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/{CLUSTER_ID}/metrics/query`

```python
query_metric(cluster_id: str, granularity: str, metric_queries: list[Mapping[str, Any]], start: str | None = None, end: str | None = None, period: str | None = None, db_name: str | None = None, collection_name: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `cluster_id` | `str` | Yes |  |
| `granularity` | `str` | Yes |  |
| `metric_queries` | `list[Mapping[str, Any]]` | Yes |  |
| `start` | `str \| None` |  | `None` |
| `end` | `str \| None` |  | `None` |
| `period` | `str \| None` |  | `None` |
| `db_name` | `str \| None` |  | `None` |
| `collection_name` | `str \| None` |  | `None` |
