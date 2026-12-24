---
title: "convert_global_cluster() | Cloud"
slug: /cloud-sdk/services/global_clusters/convert_global_cluster
sidebar_label: "convert_global_cluster()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Converts a cluster into a Global Cluster by sending a `POST` request to `/v2/globalClusters/convert`. | Cloud"
sidebar_position: 104
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# convert_global_cluster()

Converts a cluster into a Global Cluster by sending a `POST` request to `/v2/globalClusters/convert`.

## Request syntax\{#request-syntax}

```python
convert_global_cluster(
    cluster_id: str,
    global_cluster_name: str,
    secondary_clusters: list[Mapping[str, Any]],
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/globalClusters/convert`

**PARAMETERS:**

- **cluster_id** (*str*) -

    **[REQUIRED]**

    Identifier of the cluster to convert into a Global Cluster.
- **global_cluster_name** (*str*) -

    **[REQUIRED]**

    Name to assign to the Global Cluster during conversion.
- **secondary_clusters** (*list[Mapping[str, Any]]*) -

    **[REQUIRED]**

    A list of secondary cluster configurations to include in the converted Global Cluster.

**TRANSPORT PARAMETERS:**

Transport keyword arguments are omitted from the parameter list above; the method signature shows which ones the method accepts.

- **extra_query** (*Mapping[str, Any] | None*) -

    Additional query-string parameters merged into the request query. For region-plane operations, values that conflict with the client's `project_id` or `region_id` raise `ContextMismatchError`.
- **extra_body** (*Mapping[str, Any] | None*) -

    Additional JSON body fields merged into the request body on operations that send a body.
- **extra_headers** (*Mapping[str, str] | None*) -

    Additional HTTP headers merged into the request headers.
- **return_raw** (*bool*) -

    Return the full response envelope (`code` and `data`) instead of the unwrapped `data` payload. Not accepted by `iter_*` helpers.
- **timeout** (*float | tuple[float, float] | None*) -

    Request timeout in seconds (`(connect, read)` tuple or a single value); on connect helpers it is passed to the underlying client. `None` uses the client default (`(10.0, 60.0)` for HTTP; SSE requests default to `(10.0, 310.0)`). On polling helpers that also accept `poll_interval`, `timeout` bounds the overall wait and `request_timeout` bounds each HTTP request.
- **max_pages** (*int*) -

    Maximum number of pages walked by `iter_*` helpers.
- **poll_interval** (*float*) -

    Delay in seconds between status polls on helpers that wait for a terminal state.
- **stream** (*bool*) -

    Request a streaming response on streaming methods.

HTTP `GET` requests are retried up to 3 attempts with exponential backoff (`0.5s`, `1.0s`) on timeouts, connection errors, and HTTP `500`/`502`/`503`/`504`; other methods are not retried automatically.

**RETURN TYPE:**

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.global_clusters.convert_global_cluster(
        cluster_id="in01-xxxxxxxxxxxxxxxxxxxx",
        global_cluster_name="my-global-cluster",
        secondary_clusters=[{"clusterName": "secondary", "regionId": "aws-eu-central-1", "replica": 1}],
    )
```
