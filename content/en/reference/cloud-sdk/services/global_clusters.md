---
title: "global_clusters | Cloud"
slug: /cloud-sdk/services/global_clusters
sidebar_label: "global_clusters"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Generated global control-plane operations for global_clusters. | Cloud"
sidebar_position: 8
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# global_clusters

Generated global control-plane operations for global_clusters.

## Client\{#client}
- Client: `GeneratedGlobalClustersClient` — `client.global_clusters`
- Global control plane

Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter tables.

## Methods\{#methods}

### `list_global_clusters`\{#global_clusters-list_global_clusters}

List Global Clusters (GET /v2/globalClusters).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/globalClusters`

```python
list_global_clusters(page_size: int | None = None, current_page: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `page_size` | `int \| None` |  | `None` |
| `current_page` | `int \| None` |  | `None` |

**Pagination:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`globalClusters`, count=`count`

**Iteration:** `iter_global_clusters(...)` walks every page of this operation — see [`iter_global_clusters`](#global_clusters-iter_global_clusters).

### `iter_global_clusters`\{#global_clusters-iter_global_clusters}

Iterate all items from list_global_clusters across pages.

```python
iter_global_clusters(page_size: int | None = None, current_page: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `page_size` | `int \| None` |  | `None` |
| `current_page` | `int \| None` |  | `None` |

### `list_available_regions`\{#global_clusters-list_available_regions}

List Available Global Cluster Regions (GET /v2/globalClusters/availableRegions).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/globalClusters/availableRegions`

```python
list_available_regions(extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

### `convert_global_cluster`\{#global_clusters-convert_global_cluster}

Convert Cluster to Global Cluster (POST /v2/globalClusters/convert).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/globalClusters/convert`

```python
convert_global_cluster(cluster_id: str, global_cluster_name: str, secondary_clusters: list[Mapping[str, Any]], extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `cluster_id` | `str` | Yes |  |
| `global_cluster_name` | `str` | Yes |  |
| `secondary_clusters` | `list[Mapping[str, Any]]` | Yes |  |

### `create_global_cluster`\{#global_clusters-create_global_cluster}

Create Global Cluster (POST /v2/globalClusters/create).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/globalClusters/create`

```python
create_global_cluster(global_cluster_name: str, project_id: str, cu_type: str, primary_cluster: Mapping[str, Any], secondary_clusters: list[Mapping[str, Any]], cu_size: int | None = None, autoscaling: Mapping[str, Any] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `global_cluster_name` | `str` | Yes |  |
| `project_id` | `str` | Yes |  |
| `cu_type` | `str` | Yes |  |
| `primary_cluster` | `Mapping[str, Any]` | Yes |  |
| `secondary_clusters` | `list[Mapping[str, Any]]` | Yes |  |
| `cu_size` | `int \| None` |  | `None` |
| `autoscaling` | `Mapping[str, Any] \| None` |  | `None` |

### `describe_global_cluster`\{#global_clusters-describe_global_cluster}

Describe Global Cluster (GET /v2/globalClusters/\{globalClusterId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/globalClusters/{globalClusterId}`

```python
describe_global_cluster(global_cluster_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `global_cluster_id` | `str` | Yes |  |

### `delete_cluster`\{#global_clusters-delete_cluster}

Delete Global Member Cluster (DELETE /v2/globalClusters/\{globalClusterId\}/clusters/\{clusterId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `DELETE /v2/globalClusters/{globalClusterId}/clusters/{clusterId}`

```python
delete_cluster(global_cluster_id: str, cluster_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `global_cluster_id` | `str` | Yes |  |
| `cluster_id` | `str` | Yes |  |

### `failover_global_cluster`\{#global_clusters-failover_global_cluster}

Failover Global Cluster (POST /v2/globalClusters/\{globalClusterId\}/failover).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/globalClusters/{globalClusterId}/failover`

```python
failover_global_cluster(global_cluster_id: str, new_primary_cluster_id: str, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `global_cluster_id` | `str` | Yes |  |
| `new_primary_cluster_id` | `str` | Yes |  |

### `modify_global_cluster_cu`\{#global_clusters-modify_global_cluster_cu}

Modify Global Cluster CU (POST /v2/globalClusters/\{globalClusterId\}/modifyCU).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/globalClusters/{globalClusterId}/modifyCU`

```python
modify_global_cluster_cu(global_cluster_id: str, cu_size: int | None = None, autoscaling: Mapping[str, Any] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `global_cluster_id` | `str` | Yes |  |
| `cu_size` | `int \| None` |  | `None` |
| `autoscaling` | `Mapping[str, Any] \| None` |  | `None` |

### `remove_global_endpoint`\{#global_clusters-remove_global_endpoint}

Remove Global Endpoint (POST /v2/globalClusters/\{globalClusterId\}/removeGlobalEndpoint).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/globalClusters/{globalClusterId}/removeGlobalEndpoint`

```python
remove_global_endpoint(global_cluster_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `global_cluster_id` | `str` | Yes |  |

### `get_replication_lag`\{#global_clusters-get_replication_lag}

Get Global Cluster Replication Lag (GET /v2/globalClusters/\{globalClusterId\}/replicationLag).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/globalClusters/{globalClusterId}/replicationLag`

```python
get_replication_lag(global_cluster_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `global_cluster_id` | `str` | Yes |  |

### `add_secondary_cluster`\{#global_clusters-add_secondary_cluster}

Add Secondary Clusters (POST /v2/globalClusters/\{globalClusterId\}/secondaryClusters).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/globalClusters/{globalClusterId}/secondaryClusters`

```python
add_secondary_cluster(global_cluster_id: str, secondary_clusters: list[Mapping[str, Any]], extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `global_cluster_id` | `str` | Yes |  |
| `secondary_clusters` | `list[Mapping[str, Any]]` | Yes |  |

### `switchover_global_cluster`\{#global_clusters-switchover_global_cluster}

Switchover Global Cluster (POST /v2/globalClusters/\{globalClusterId\}/switchover).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/globalClusters/{globalClusterId}/switchover`

```python
switchover_global_cluster(global_cluster_id: str, new_primary_cluster_id: str, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `global_cluster_id` | `str` | Yes |  |
| `new_primary_cluster_id` | `str` | Yes |  |
