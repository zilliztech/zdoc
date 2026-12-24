---
title: "create_query_cluster() | Cloud"
slug: /cloud-sdk/services/clusters/create_query_cluster
sidebar_label: "create_query_cluster()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create an On-Demand cluster via `POST /v2/clusters/createOnDemandCluster`. | Cloud"
sidebar_position: 71
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_query_cluster()

Create an On-Demand cluster via `POST /v2/clusters/createOnDemandCluster`.

## Request syntax\{#request-syntax}

```python
create_query_cluster(
    project_id: str,
    region_id: str,
    cu_size: int,
    cluster_name: str,
    auto_suspend: str | None = None,
    max_query_node_cu: int | None = None,
    max_query_node_replicas: int | None = None,
    description: str | None = None,
    keep_warm: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/createOnDemandCluster`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**

    Identifier of the Zilliz Cloud project for the new cluster.
- **region_id** (*str*) -

    **[REQUIRED]**

    Identifier of the cloud region where the cluster is created (for example, `aws-us-west-2`).
- **cu_size** (*int*) -

    **[REQUIRED]**

    Compute unit (CU) size assigned to the cluster.
- **cluster_name** (*str*) -

    **[REQUIRED]**

    Name assigned to the On-Demand Cluster.
- **auto_suspend** (*str | None*) -

    Duration string for the idle auto-suspend window, for example `60s`, `5m`, `1h`, or `10d`.
- **max_query_node_cu** (*int | None*) -

    Maximum compute units available to query nodes.
- **max_query_node_replicas** (*int | None*) -

    Maximum number of query-node replicas that can run.
- **description** (*str | None*) -

    Optional description for the cluster being created.
- **keep_warm** (*Mapping[str, Any] | None*) -

    Optional keep-warm schedule for the cluster.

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
    result = client.clusters.create_query_cluster(
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
        region_id="aws-us-west-2",
        cu_size=8,
        cluster_name="my-cluster",
    )
```
