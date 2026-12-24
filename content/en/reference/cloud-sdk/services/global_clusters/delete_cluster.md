---
title: "delete_cluster() | Cloud"
slug: /cloud-sdk/services/global_clusters/delete_cluster
sidebar_label: "delete_cluster()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Deletes a member cluster from a Global Cluster by sending a `DELETE` request to `/v2/globalClusters/{globalClusterId}/clusters/{clusterId}`. | Cloud"
sidebar_position: 106
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# delete_cluster()

Deletes a member cluster from a Global Cluster by sending a `DELETE` request to `/v2/globalClusters/{globalClusterId}/clusters/{clusterId}`.

## Request syntax\{#request-syntax}

```python
delete_cluster(
    global_cluster_id: str,
    cluster_id: str,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `DELETE /v2/globalClusters/{globalClusterId}/clusters/{clusterId}`

**PARAMETERS:**

- **global_cluster_id** (*str*) -

    **[REQUIRED]**

    Identifier of the Global Cluster whose member cluster should be deleted.
- **cluster_id** (*str*) -

    **[REQUIRED]**

    ID of the cluster to delete.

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
    result = client.global_clusters.delete_cluster(
        global_cluster_id="gc-xxxxxxxxxxxxxxxxxxxx",
        cluster_id="in01-xxxxxxxxxxxxxxxxxxxx",
    )
```
