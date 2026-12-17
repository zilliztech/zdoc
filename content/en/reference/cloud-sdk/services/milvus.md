---
title: "milvus | Cloud"
slug: /cloud-sdk/services/milvus
sidebar_label: "milvus"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Entrypoint for Milvus REST data-plane operations and native pymilvus connections. | Cloud"
sidebar_position: 21
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# milvus

Entrypoint for Milvus REST data-plane operations and native pymilvus connections.

## Client\{#client}
- Client: `MilvusDataClient` — `client.milvus`
- Data plane

Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter tables.

## Methods\{#methods}

### `milvus` — `MilvusDataClient`\{#section-milvus}

#### `restore_snapshot`\{#milvus-restore_snapshot}

Restore a collection snapshot and optionally wait until the restore job completes.

```python
restore_snapshot(source_collection_name: str, target_collection_name: str, snapshot_name: str, cluster_id: str | None = None, endpoint: str | None = None, db_name: str = '', source_db_name: str | None = None, target_db_name: str | None = None, wait: bool = True, poll_interval: float = 2, timeout: float | None = 600, token: str | None = None, on_demand: bool | None = None, allow_custom_endpoint: bool = False, extra_body: Mapping[str, Any] | None = None, extra_query: Mapping[str, str] | None = None, extra_headers: Mapping[str, str] | None = None, request_timeout: float | tuple[float, float] | None = None) -> dict[str, Any]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `source_collection_name` | `str` | Yes |  |
| `target_collection_name` | `str` | Yes |  |
| `snapshot_name` | `str` | Yes |  |
| `cluster_id` | `str \| None` |  | `None` |
| `endpoint` | `str \| None` |  | `None` |
| `db_name` | `str` |  | `''` |
| `source_db_name` | `str \| None` |  | `None` |
| `target_db_name` | `str \| None` |  | `None` |
| `wait` | `bool` |  | `True` |
| `token` | `str \| None` |  | `None` |
| `on_demand` | `bool \| None` |  | `None` |
| `allow_custom_endpoint` | `bool` |  | `False` |
| `request_timeout` | `float \| tuple[float, float] \| None` |  | `None` |

#### `restore_external_snapshot`\{#milvus-restore_external_snapshot}

Restore an external snapshot (e.g. from ray-milvus) into a new collection and optionally wait.

```python
restore_external_snapshot(target_collection_name: str, snapshot_metadata_uri: str, cluster_id: str | None = None, endpoint: str | None = None, db_name: str = '', external_spec: str | Mapping[str, Any] | None = None, wait: bool = True, poll_interval: float = 2, timeout: float | None = 600, token: str | None = None, on_demand: bool | None = None, allow_custom_endpoint: bool = False, extra_body: Mapping[str, Any] | None = None, extra_query: Mapping[str, str] | None = None, extra_headers: Mapping[str, str] | None = None, request_timeout: float | tuple[float, float] | None = None) -> dict[str, Any]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `target_collection_name` | `str` | Yes |  |
| `snapshot_metadata_uri` | `str` | Yes |  |
| `cluster_id` | `str \| None` |  | `None` |
| `endpoint` | `str \| None` |  | `None` |
| `db_name` | `str` |  | `''` |
| `external_spec` | `str \| Mapping[str, Any] \| None` |  | `None` |
| `wait` | `bool` |  | `True` |
| `token` | `str \| None` |  | `None` |
| `on_demand` | `bool \| None` |  | `None` |
| `allow_custom_endpoint` | `bool` |  | `False` |
| `request_timeout` | `float \| tuple[float, float] \| None` |  | `None` |

#### `rest`\{#milvus-rest}

Return a zero-pymilvus Milvus v2 REST client bound to a cluster, endpoint, or project Kite.

```python
rest(cluster_id: str | None = None, endpoint: str | None = None, db_name: str = '', token: str | None = None, timeout: float | tuple[float, float] | None = None, on_demand: bool | None = None, allow_custom_endpoint: bool = False) -> MilvusRestClient
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `cluster_id` | `str \| None` |  | `None` |
| `endpoint` | `str \| None` |  | `None` |
| `db_name` | `str` |  | `''` |
| `token` | `str \| None` |  | `None` |
| `on_demand` | `bool \| None` |  | `None` |
| `allow_custom_endpoint` | `bool` |  | `False` |

#### `connect`\{#milvus-connect}

Create a native pymilvus.MilvusClient for an online cluster, in07 query cluster, or project Kite.

```python
connect(cluster_id: str | None = None, db_name: str = '', timeout: float | None = None, token: str | None = None, on_demand: bool | None = None) -> MilvusClient
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `cluster_id` | `str \| None` |  | `None` |
| `db_name` | `str` |  | `''` |
| `token` | `str \| None` |  | `None` |
| `on_demand` | `bool \| None` |  | `None` |

### `milvus.collections` — `MilvusCollectionsClient`\{#section-milvus-collections}

#### `create`\{#milvus-collections-create}

Create a collection using quick mode (dimension/metric_type) or a full schema body.

```python
create(collection_name: str | None = None, dimension: int | None = None, metric_type: str | None = None, id_type: str | None = None, auto_id: bool | None = None, primary_field_name: str | None = None, vector_field_name: str | None = None, schema: Mapping[str, Any] | None = None, index_params: Sequence[Mapping[str, Any]] | None = None, params: Mapping[str, Any] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str \| None` |  | `None` |
| `dimension` | `int \| None` |  | `None` |
| `metric_type` | `str \| None` |  | `None` |
| `id_type` | `str \| None` |  | `None` |
| `auto_id` | `bool \| None` |  | `None` |
| `primary_field_name` | `str \| None` |  | `None` |
| `vector_field_name` | `str \| None` |  | `None` |
| `schema` | `Mapping[str, Any] \| None` |  | `None` |
| `index_params` | `Sequence[Mapping[str, Any]] \| None` |  | `None` |
| `params` | `Mapping[str, Any] \| None` |  | `None` |

#### `list`\{#milvus-collections-list}

List all collection names in the target database.

```python
list() -> Any
```

#### `describe`\{#milvus-collections-describe}

Describe a collection schema and metadata.

```python
describe(collection_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |

#### `drop`\{#milvus-collections-drop}

Drop a collection and all of its stored data.

```python
drop(collection_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |

#### `rename`\{#milvus-collections-rename}

Rename a collection (optionally moving it into new_db_name).

```python
rename(collection_name: str, new_collection_name: str, new_db_name: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |
| `new_collection_name` | `str` | Yes |  |
| `new_db_name` | `str \| None` |  | `None` |

#### `load`\{#milvus-collections-load}

Load a collection into memory for vector search and query operations.

```python
load(collection_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |

#### `release`\{#milvus-collections-release}

Release a loaded collection from query-node memory.

```python
release(collection_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |

#### `get_load_state`\{#milvus-collections-get_load_state}

Return the current load state of a collection.

```python
get_load_state(collection_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |

#### `get_stats`\{#milvus-collections-get_stats}

Return collection row-count and storage statistics.

```python
get_stats(collection_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |

#### `has`\{#milvus-collections-has}

Check whether a collection exists.

```python
has(collection_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |

#### `flush`\{#milvus-collections-flush}

Seal and persist buffered segments for a collection.

```python
flush(collection_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |

#### `compact`\{#milvus-collections-compact}

Trigger manual compaction on a collection.

```python
compact(collection_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |

### `milvus.vectors` — `MilvusVectorsClient`\{#section-milvus-vectors}

#### `insert`\{#milvus-vectors-insert}

Insert entities into a collection.

```python
insert(collection_name: str | None = None, data: Sequence[Mapping[str, Any]] | Mapping[str, Any] | None = None, partition_name: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str \| None` |  | `None` |
| `data` | `Sequence[Mapping[str, Any]] \| Mapping[str, Any] \| None` |  | `None` |
| `partition_name` | `str \| None` |  | `None` |

#### `upsert`\{#milvus-vectors-upsert}

Upsert (insert or overwrite) entities in a collection.

```python
upsert(collection_name: str | None = None, data: Sequence[Mapping[str, Any]] | Mapping[str, Any] | None = None, partition_name: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str \| None` |  | `None` |
| `data` | `Sequence[Mapping[str, Any]] \| Mapping[str, Any] \| None` |  | `None` |
| `partition_name` | `str \| None` |  | `None` |

#### `search`\{#milvus-vectors-search}

Perform approximate nearest neighbor vector search.

```python
search(collection_name: str, data: Sequence[Any], anns_field: str | None = None, limit: int | None = None, filter: str | None = None, output_fields: Sequence[str] | None = None, search_params: Mapping[str, Any] | None = None, partition_names: Sequence[str] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |
| `data` | `Sequence[Any]` | Yes |  |
| `anns_field` | `str \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |
| `filter` | `str \| None` |  | `None` |
| `output_fields` | `Sequence[str] \| None` |  | `None` |
| `search_params` | `Mapping[str, Any] \| None` |  | `None` |
| `partition_names` | `Sequence[str] \| None` |  | `None` |

#### `hybrid_search`\{#milvus-vectors-hybrid_search}

Perform multi-vector hybrid search with reranking.

```python
hybrid_search(collection_name: str | None = None, search: Sequence[Mapping[str, Any]] | None = None, rerank: Mapping[str, Any] | None = None, limit: int | None = None, output_fields: Sequence[str] | None = None, partition_names: Sequence[str] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str \| None` |  | `None` |
| `search` | `Sequence[Mapping[str, Any]] \| None` |  | `None` |
| `rerank` | `Mapping[str, Any] \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |
| `output_fields` | `Sequence[str] \| None` |  | `None` |
| `partition_names` | `Sequence[str] \| None` |  | `None` |

#### `query`\{#milvus-vectors-query}

Query entities using a boolean scalar filter expression.

```python
query(collection_name: str, filter: str, limit: int | None = None, output_fields: Sequence[str] | None = None, partition_names: Sequence[str] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |
| `filter` | `str` | Yes |  |
| `limit` | `int \| None` |  | `None` |
| `output_fields` | `Sequence[str] \| None` |  | `None` |
| `partition_names` | `Sequence[str] \| None` |  | `None` |

#### `get`\{#milvus-vectors-get}

Retrieve entities by primary key ID(s).

```python
get(collection_name: str, id: Sequence[int | str] | int | str, output_fields: Sequence[str] | None = None, partition_names: Sequence[str] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |
| `id` | `Sequence[int \| str] \| int \| str` | Yes |  |
| `output_fields` | `Sequence[str] \| None` |  | `None` |
| `partition_names` | `Sequence[str] \| None` |  | `None` |

#### `delete`\{#milvus-vectors-delete}

Delete entities matching a filter expression.

```python
delete(collection_name: str, filter: str, partition_name: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |
| `filter` | `str` | Yes |  |
| `partition_name` | `str \| None` |  | `None` |

### `milvus.databases` — `MilvusDatabasesClient`\{#section-milvus-databases}

#### `create`\{#milvus-databases-create}

Create a new database.

```python
create(db_name: str | None = None, properties: Mapping[str, Any] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `db_name` | `str \| None` |  | `None` |
| `properties` | `Mapping[str, Any] \| None` |  | `None` |

#### `list`\{#milvus-databases-list}

List all databases on the target endpoint.

```python
list() -> Any
```

#### `describe`\{#milvus-databases-describe}

Describe database properties and configuration.

```python
describe(db_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `db_name` | `str` | Yes |  |

#### `drop`\{#milvus-databases-drop}

Drop an empty database.

```python
drop(db_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `db_name` | `str` | Yes |  |

### `milvus.indexes` — `MilvusIndexesClient`\{#section-milvus-indexes}

#### `create`\{#milvus-indexes-create}

Create one or more indexes on a collection.

```python
create(collection_name: str | None = None, index_params: Sequence[Mapping[str, Any]] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str \| None` |  | `None` |
| `index_params` | `Sequence[Mapping[str, Any]] \| None` |  | `None` |

#### `list`\{#milvus-indexes-list}

List all index names for a collection.

```python
list(collection_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |

#### `describe`\{#milvus-indexes-describe}

Describe index build progress and parameters.

```python
describe(collection_name: str, index_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |
| `index_name` | `str` | Yes |  |

#### `drop`\{#milvus-indexes-drop}

Drop an index from a collection.

```python
drop(collection_name: str, index_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |
| `index_name` | `str` | Yes |  |

### `milvus.partitions` — `MilvusPartitionsClient`\{#section-milvus-partitions}

#### `create`\{#milvus-partitions-create}

Create a partition in a collection.

```python
create(collection_name: str, partition_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |
| `partition_name` | `str` | Yes |  |

#### `list`\{#milvus-partitions-list}

List all partition names in a collection.

```python
list(collection_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |

#### `drop`\{#milvus-partitions-drop}

Drop a partition from a collection.

```python
drop(collection_name: str, partition_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |
| `partition_name` | `str` | Yes |  |

#### `has`\{#milvus-partitions-has}

Check whether a partition exists in a collection.

```python
has(collection_name: str, partition_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |
| `partition_name` | `str` | Yes |  |

#### `get_stats`\{#milvus-partitions-get_stats}

Return statistics for a partition.

```python
get_stats(collection_name: str, partition_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |
| `partition_name` | `str` | Yes |  |

#### `load`\{#milvus-partitions-load}

Load one or more partitions into memory.

```python
load(collection_name: str, partition_names: Sequence[str]) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |
| `partition_names` | `Sequence[str]` | Yes |  |

#### `release`\{#milvus-partitions-release}

Release one or more partitions from memory.

```python
release(collection_name: str, partition_names: Sequence[str]) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |
| `partition_names` | `Sequence[str]` | Yes |  |

### `milvus.users` — `MilvusUsersClient`\{#section-milvus-users}

#### `create`\{#milvus-users-create}

Create a new database user.

```python
create(user_name: str, password: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `user_name` | `str` | Yes |  |
| `password` | `str` | Yes |  |

#### `list`\{#milvus-users-list}

List all database users.

```python
list() -> Any
```

#### `describe`\{#milvus-users-describe}

Describe a database user and assigned roles.

```python
describe(user_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `user_name` | `str` | Yes |  |

#### `drop`\{#milvus-users-drop}

Drop a database user.

```python
drop(user_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `user_name` | `str` | Yes |  |

#### `update_password`\{#milvus-users-update_password}

Update a database user password.

```python
update_password(user_name: str, password: str, new_password: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `user_name` | `str` | Yes |  |
| `password` | `str` | Yes |  |
| `new_password` | `str` | Yes |  |

#### `grant_role`\{#milvus-users-grant_role}

Grant a role to a database user.

```python
grant_role(user_name: str, role_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `user_name` | `str` | Yes |  |
| `role_name` | `str` | Yes |  |

#### `revoke_role`\{#milvus-users-revoke_role}

Revoke a role from a database user.

```python
revoke_role(user_name: str, role_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `user_name` | `str` | Yes |  |
| `role_name` | `str` | Yes |  |

### `milvus.roles` — `MilvusRolesClient`\{#section-milvus-roles}

#### `create`\{#milvus-roles-create}

Create a new access-control role.

```python
create(role_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `role_name` | `str` | Yes |  |

#### `list`\{#milvus-roles-list}

List all access-control roles.

```python
list() -> Any
```

#### `describe`\{#milvus-roles-describe}

Describe a role and its granted privileges.

```python
describe(role_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `role_name` | `str` | Yes |  |

#### `drop`\{#milvus-roles-drop}

Drop an access-control role.

```python
drop(role_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `role_name` | `str` | Yes |  |

#### `grant_privilege`\{#milvus-roles-grant_privilege}

Grant a privilege or privilege group to a role.

```python
grant_privilege(role_name: str, privilege: str, collection_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `role_name` | `str` | Yes |  |
| `privilege` | `str` | Yes |  |
| `collection_name` | `str` | Yes |  |

#### `revoke_privilege`\{#milvus-roles-revoke_privilege}

Revoke a privilege or privilege group from a role.

```python
revoke_privilege(role_name: str, privilege: str, collection_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `role_name` | `str` | Yes |  |
| `privilege` | `str` | Yes |  |
| `collection_name` | `str` | Yes |  |

### `milvus.aliases` — `MilvusAliasesClient`\{#section-milvus-aliases}

#### `create`\{#milvus-aliases-create}

Create an alias pointing to a collection.

```python
create(collection_name: str, alias_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |
| `alias_name` | `str` | Yes |  |

#### `list`\{#milvus-aliases-list}

List aliases in a database (optionally filtered by collection_name).

```python
list(collection_name: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str \| None` |  | `None` |

#### `describe`\{#milvus-aliases-describe}

Describe an alias target collection.

```python
describe(alias_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `alias_name` | `str` | Yes |  |

#### `alter`\{#milvus-aliases-alter}

Reassign an existing alias to another collection.

```python
alter(collection_name: str, alias_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |
| `alias_name` | `str` | Yes |  |

#### `drop`\{#milvus-aliases-drop}

Drop an alias.

```python
drop(alias_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `alias_name` | `str` | Yes |  |

### `milvus.external_collections` — `MilvusExternalCollectionsClient`\{#section-milvus-external_collections}

#### `refresh`\{#milvus-external_collections-refresh}

Trigger a refresh job for an external collection.

```python
refresh(collection_name: str, external_source: str | None = None, external_spec: str | Mapping[str, Any] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |
| `external_source` | `str \| None` |  | `None` |
| `external_spec` | `str \| Mapping[str, Any] \| None` |  | `None` |

#### `describe`\{#milvus-external_collections-describe}

Describe the status of an external collection refresh job.

```python
describe(job_id: int) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `job_id` | `int` | Yes |  |

#### `list`\{#milvus-external_collections-list}

List external collection refresh jobs.

```python
list(collection_name: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str \| None` |  | `None` |

### `milvus.snapshots` — `MilvusSnapshotsClient`\{#section-milvus-snapshots}

#### `create`\{#milvus-snapshots-create}

Create a point-in-time snapshot of a collection.

```python
create(collection_name: str, snapshot_name: str, description: str | None = None, compaction_protection_seconds: int | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |
| `snapshot_name` | `str` | Yes |  |
| `description` | `str \| None` |  | `None` |
| `compaction_protection_seconds` | `int \| None` |  | `None` |

#### `describe`\{#milvus-snapshots-describe}

Describe a collection snapshot.

```python
describe(collection_name: str, snapshot_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |
| `snapshot_name` | `str` | Yes |  |

#### `list`\{#milvus-snapshots-list}

List snapshots for a collection.

```python
list(collection_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |

#### `drop`\{#milvus-snapshots-drop}

Drop a collection snapshot.

```python
drop(collection_name: str, snapshot_name: str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str` | Yes |  |
| `snapshot_name` | `str` | Yes |  |

#### `restore`\{#milvus-snapshots-restore}

Start restoring a snapshot into a target collection.

```python
restore(source_collection_name: str, target_collection_name: str, snapshot_name: str, source_db_name: str | None = None, target_db_name: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `source_collection_name` | `str` | Yes |  |
| `target_collection_name` | `str` | Yes |  |
| `snapshot_name` | `str` | Yes |  |
| `source_db_name` | `str \| None` |  | `None` |
| `target_db_name` | `str \| None` |  | `None` |

#### `restore_external`\{#milvus-snapshots-restore_external}

Start restoring an external snapshot (e.g. written by ray-milvus) into a new target collection.

```python
restore_external(target_collection_name: str, snapshot_metadata_uri: str, external_spec: str | Mapping[str, Any] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `target_collection_name` | `str` | Yes |  |
| `snapshot_metadata_uri` | `str` | Yes |  |
| `external_spec` | `str \| Mapping[str, Any] \| None` |  | `None` |

#### `get_restore_job`\{#milvus-snapshots-get_restore_job}

Describe the state of a snapshot restore job.

```python
get_restore_job(job_id: int | str) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `job_id` | `int \| str` | Yes |  |

#### `list_restore_jobs`\{#milvus-snapshots-list_restore_jobs}

List snapshot restore jobs in a database (optionally filtered by collection_name).

```python
list_restore_jobs(collection_name: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `collection_name` | `str \| None` |  | `None` |
