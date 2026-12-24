---
title: "create_global_cluster() | Cloud"
slug: /cloud-sdk/services/global_clusters/create_global_cluster
sidebar_label: "create_global_cluster()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Creates a Global Cluster by sending a `POST` request to `/v2/globalClusters/create`. | Cloud"
sidebar_position: 105
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_global_cluster()

Creates a Global Cluster by sending a `POST` request to `/v2/globalClusters/create`.

## Request syntax\{#request-syntax}

```python
create_global_cluster(
    global_cluster_name: str,
    project_id: str,
    cu_type: str,
    primary_cluster: Mapping[str, Any],
    secondary_clusters: list[Mapping[str, Any]],
    cu_size: int | None = None,
    autoscaling: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/globalClusters/create`

**PARAMETERS:**

- **global_cluster_name** (*str*) -

    **[REQUIRED]**

    Name of the Global Cluster to create.
- **project_id** (*str*) -

    **[REQUIRED]**

    The Zilliz Cloud project identifier.
- **cu_type** (*str*) -

    **[REQUIRED]**

    The compute unit (CU) type to use for the Global Cluster.
- **primary_cluster** (*Mapping[str, Any]*) -

    **[REQUIRED]**

    Configuration for the primary cluster of the Global Cluster.
- **secondary_clusters** (*list[Mapping[str, Any]]*) -

    **[REQUIRED]**

    List of secondary cluster configurations for the Global Cluster.
- **cu_size** (*int | None*) -

    The optional compute unit (CU) size for the cluster.
- **autoscaling** (*Mapping[str, Any] | None*) -

    Autoscaling settings to apply to the cluster.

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
    result = client.global_clusters.create_global_cluster(
        global_cluster_name="my-global-cluster",
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
        cu_type="Performance-optimized",
        primary_cluster={"clusterName": "primary", "regionId": "aws-us-west-2", "replica": 1},
        secondary_clusters=[{"clusterName": "secondary", "regionId": "aws-eu-central-1", "replica": 1}],
    )
```
