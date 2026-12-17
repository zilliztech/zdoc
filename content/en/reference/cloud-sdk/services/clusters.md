---
title: "clusters | Cloud"
slug: /cloud-sdk/services/clusters
sidebar_label: "clusters"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Global Cluster control-plane client with consolidated On-Demand Compute operations. | Cloud"
sidebar_position: 6
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# clusters

Global Cluster control-plane client with consolidated On-Demand Compute operations.

## Client\{#client}
- Client: `ClustersClient` — `client.clusters`
- Global control plane

Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter tables.

## Methods\{#methods}

### `clusters` — `ClustersClient`\{#section-clusters}

#### `list_clusters`\{#clusters-list_clusters}

List Clusters (GET /v2/clusters).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/clusters`

```python
list_clusters(page_size: int | None = None, current_page: int | None = None, region_id: str | None = None, project_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `page_size` | `int \| None` |  | `None` |
| `current_page` | `int \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `project_id` | `str \| None` |  | `None` |

**Pagination:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`clusters`, count=`count`

**Iteration:** `iter_clusters(...)` walks every page of this operation — see [`iter_clusters`](#clusters-iter_clusters).

#### `iter_clusters`\{#clusters-iter_clusters}

Iterate all items from list_clusters across pages.

```python
iter_clusters(page_size: int | None = None, current_page: int | None = None, region_id: str | None = None, project_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `page_size` | `int \| None` |  | `None` |
| `current_page` | `int \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `project_id` | `str \| None` |  | `None` |

#### `create_dedicated`\{#clusters-create_dedicated}

Create Dedicated Cluster (POST /v2/clusters/createDedicated).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/createDedicated`

```python
create_dedicated(cluster_name: str, project_id: str, cu_type: str, region_id: str | None = None, description: str | None = None, plan: str | None = None, cu_size: int | None = None, replica: int | None = None, autoscaling: Mapping[str, Any] | None = None, labels: Mapping[str, Any] | None = None, bucket_info: Mapping[str, Any] | None = None, key_identifier: str | None = None, version: Mapping[str, Any] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `cluster_name` | `str` | Yes |  |
| `project_id` | `str` | Yes |  |
| `cu_type` | `str` | Yes |  |
| `region_id` | `str \| None` |  | `None` |
| `description` | `str \| None` |  | `None` |
| `plan` | `str \| None` |  | `None` |
| `cu_size` | `int \| None` |  | `None` |
| `replica` | `int \| None` |  | `None` |
| `autoscaling` | `Mapping[str, Any] \| None` |  | `None` |
| `labels` | `Mapping[str, Any] \| None` |  | `None` |
| `bucket_info` | `Mapping[str, Any] \| None` |  | `None` |
| `key_identifier` | `str \| None` |  | `None` |
| `version` | `Mapping[str, Any] \| None` |  | `None` |

#### `create_free`\{#clusters-create_free}

Create Free Cluster (POST /v2/clusters/createFree).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/createFree`

```python
create_free(region_id: str, cluster_name: str, project_id: str, description: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `region_id` | `str` | Yes |  |
| `cluster_name` | `str` | Yes |  |
| `project_id` | `str` | Yes |  |
| `description` | `str \| None` |  | `None` |

#### `create_query_cluster`\{#clusters-create_query_cluster}

Create On-Demand Cluster (POST /v2/clusters/createOnDemandCluster).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/createOnDemandCluster`

```python
create_query_cluster(project_id: str, region_id: str, cu_size: int, cluster_name: str, auto_suspend: str | None = None, max_query_node_cu: int | None = None, max_query_node_replicas: int | None = None, description: str | None = None, keep_warm: Mapping[str, Any] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `region_id` | `str` | Yes |  |
| `cu_size` | `int` | Yes |  |
| `cluster_name` | `str` | Yes |  |
| `auto_suspend` | `str \| None` |  | `None` |
| `max_query_node_cu` | `int \| None` |  | `None` |
| `max_query_node_replicas` | `int \| None` |  | `None` |
| `description` | `str \| None` |  | `None` |
| `keep_warm` | `Mapping[str, Any] \| None` |  | `None` |

#### `create_serverless`\{#clusters-create_serverless}

Create Serverless Cluster (POST /v2/clusters/createServerless).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/createServerless`

```python
create_serverless(region_id: str, cluster_name: str, project_id: str, description: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `region_id` | `str` | Yes |  |
| `cluster_name` | `str` | Yes |  |
| `project_id` | `str` | Yes |  |
| `description` | `str \| None` |  | `None` |

#### `list_query_clusters`\{#clusters-list_query_clusters}

List On-Demand Clusters (GET /v2/clusters/onDemandClusters).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/clusters/onDemandClusters`

```python
list_query_clusters(project_id: str, region_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `region_id` | `str` | Yes |  |

#### `drop_query_cluster`\{#clusters-drop_query_cluster}

Delete On-Demand Cluster (DELETE /v2/clusters/onDemandClusters/\{CLUSTER_ID\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `DELETE /v2/clusters/onDemandClusters/{CLUSTER_ID}`

```python
drop_query_cluster(cluster_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `cluster_id` | `str` | Yes |  |

#### `describe_query_cluster`\{#clusters-describe_query_cluster}

Describe On-Demand Cluster (GET /v2/clusters/onDemandClusters/\{CLUSTER_ID\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/clusters/onDemandClusters/{CLUSTER_ID}`

```python
describe_query_cluster(cluster_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `cluster_id` | `str` | Yes |  |

#### `patch_query_cluster`\{#clusters-patch_query_cluster}

Update On-Demand Cluster (PATCH /v2/clusters/onDemandClusters/\{CLUSTER_ID\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `PATCH /v2/clusters/onDemandClusters/{CLUSTER_ID}`

```python
patch_query_cluster(cluster_id: str, auto_suspend: str | None = None, cluster_name: str | None = None, description: str | None = None, cu_size: int | None = None, keep_warm: Mapping[str, Any] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `cluster_id` | `str` | Yes |  |
| `auto_suspend` | `str \| None` |  | `None` |
| `cluster_name` | `str \| None` |  | `None` |
| `description` | `str \| None` |  | `None` |
| `cu_size` | `int \| None` |  | `None` |
| `keep_warm` | `Mapping[str, Any] \| None` |  | `None` |

#### `modify_query_cluster_properties`\{#clusters-modify_query_cluster_properties}

Update On-Demand Cluster Info (POST /v2/clusters/onDemandClusters/\{CLUSTER_ID\}/modifyProperties).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/onDemandClusters/{CLUSTER_ID}/modifyProperties`

```python
modify_query_cluster_properties(cluster_id: str, org_id: str | None = None, cluster_name: str | None = None, description: str | None = None, public_address_enabled: bool | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `cluster_id` | `str` | Yes |  |
| `org_id` | `str \| None` |  | `None` |
| `cluster_name` | `str \| None` |  | `None` |
| `description` | `str \| None` |  | `None` |
| `public_address_enabled` | `bool \| None` |  | `None` |

#### `list_cluster_version_options`\{#clusters-list_cluster_version_options}

List Cluster Version Options (GET /v2/clusters/versions).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/clusters/versions`

```python
list_cluster_version_options(region_id: str | None = None, backup_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `region_id` | `str \| None` |  | `None` |
| `backup_id` | `str \| None` |  | `None` |

#### `describe_cluster`\{#clusters-describe_cluster}

Describe Cluster (GET /v2/clusters/\{CLUSTER_ID\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/clusters/{CLUSTER_ID}`

```python
describe_cluster(cluster_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `cluster_id` | `str` | Yes |  |

#### `patch_properties`\{#clusters-patch_properties}

Update Dedicated Cluster (PATCH /v2/clusters/\{CLUSTER_ID\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `PATCH /v2/clusters/{CLUSTER_ID}`

```python
patch_properties(cluster_id: str, org_id: str | None = None, cluster_name: str | None = None, description: str | None = None, public_address_enabled: bool | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `cluster_id` | `str` | Yes |  |
| `org_id` | `str \| None` |  | `None` |
| `cluster_name` | `str \| None` |  | `None` |
| `description` | `str \| None` |  | `None` |
| `public_address_enabled` | `bool \| None` |  | `None` |

#### `drop`\{#clusters-drop}

Drop Cluster (DELETE /v2/clusters/\{CLUSTER_ID\}/drop).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `DELETE /v2/clusters/{CLUSTER_ID}/drop`

```python
drop(cluster_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `cluster_id` | `str` | Yes |  |

#### `get_cluster_labels`\{#clusters-get_cluster_labels}

Get Cluster Labels (GET /v2/clusters/\{CLUSTER_ID\}/labels).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/clusters/{CLUSTER_ID}/labels`

```python
get_cluster_labels(cluster_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `cluster_id` | `str` | Yes |  |

#### `replace_cluster_labels`\{#clusters-replace_cluster_labels}

Replace Cluster Labels (PUT /v2/clusters/\{CLUSTER_ID\}/labels).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `PUT /v2/clusters/{CLUSTER_ID}/labels`

```python
replace_cluster_labels(cluster_id: str, labels: Mapping[str, Any] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `cluster_id` | `str` | Yes |  |
| `labels` | `Mapping[str, Any] \| None` |  | `None` |

#### `modify`\{#clusters-modify}

Modify Cluster (POST /v2/clusters/\{CLUSTER_ID\}/modify).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/{CLUSTER_ID}/modify`

```python
modify(cluster_id: str, cu_size: int | None = None, replica: int | None = None, autoscaling: Mapping[str, Any] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `cluster_id` | `str` | Yes |  |
| `cu_size` | `int \| None` |  | `None` |
| `replica` | `int \| None` |  | `None` |
| `autoscaling` | `Mapping[str, Any] \| None` |  | `None` |

#### `modify_cluster_properties`\{#clusters-modify_cluster_properties}

Modify Cluster Properties (POST /v2/clusters/\{CLUSTER_ID\}/modifyProperties).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/{CLUSTER_ID}/modifyProperties`

```python
modify_cluster_properties(cluster_id: str, cluster_name: str | None = None, description: str | None = None, public_address_enabled: bool | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `cluster_id` | `str` | Yes |  |
| `cluster_name` | `str \| None` |  | `None` |
| `description` | `str \| None` |  | `None` |
| `public_address_enabled` | `bool \| None` |  | `None` |

#### `modify_replica`\{#clusters-modify_replica}

Modify Cluster Replica (POST /v2/clusters/\{CLUSTER_ID\}/modifyReplica).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/{CLUSTER_ID}/modifyReplica`

```python
modify_replica(cluster_id: str, replica: int | None = None, autoscaling: Mapping[str, Any] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `cluster_id` | `str` | Yes |  |
| `replica` | `int \| None` |  | `None` |
| `autoscaling` | `Mapping[str, Any] \| None` |  | `None` |

#### `resume`\{#clusters-resume}

Resume Cluster (POST /v2/clusters/\{CLUSTER_ID\}/resume).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/{CLUSTER_ID}/resume`

```python
resume(cluster_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `cluster_id` | `str` | Yes |  |

#### `suspend_cluster`\{#clusters-suspend_cluster}

Suspend Cluster (POST /v2/clusters/\{CLUSTER_ID\}/suspend).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/{CLUSTER_ID}/suspend`

```python
suspend_cluster(cluster_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `cluster_id` | `str` | Yes |  |

### `clusters.on_demand` — `GeneratedOnDemandComputeClient`\{#section-clusters-on_demand}

#### `describe`\{#clusters-on_demand-describe}

Describe On-Demand Compute (GET /v2/on-demand-compute).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/on-demand-compute`

```python
describe(project_id: str, region_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `region_id` | `str` | Yes |  |

#### `enable`\{#clusters-on_demand-enable}

Enable On-Demand Compute (POST /v2/on-demand-compute/enable).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/on-demand-compute/enable`

```python
enable(project_id: str, region_id: str, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `region_id` | `str` | Yes |  |
