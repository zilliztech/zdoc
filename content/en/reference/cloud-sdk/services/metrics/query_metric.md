---
title: "query_metric() | Cloud"
slug: /cloud-sdk/services/metrics/query_metric
sidebar_label: "query_metric()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Query Cluster Metrics (POST /v2/clusters/\\{CLUSTER_ID\\}/metrics/query). | Cloud"
sidebar_position: 125
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# query_metric()

Query Cluster Metrics (POST /v2/clusters/\{CLUSTER_ID\}/metrics/query).

## Request syntax\{#request-syntax}

```python
query_metric(
    cluster_id: str,
    granularity: str,
    metric_queries: list[Mapping[str, Any]],
    start: str | None = None,
    end: str | None = None,
    period: str | None = None,
    db_name: str | None = None,
    collection_name: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/{CLUSTER_ID}/metrics/query`

**PARAMETERS:**

- **cluster_id** (*str*) -

    **[REQUIRED]**
- **granularity** (*str*) -

    **[REQUIRED]**
- **metric_queries** (*list[Mapping[str, Any]]*) -

    **[REQUIRED]**
- **start** (*str | None*) -
- **end** (*str | None*) -
- **period** (*str | None*) -
- **db_name** (*str | None*) -
- **collection_name** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
