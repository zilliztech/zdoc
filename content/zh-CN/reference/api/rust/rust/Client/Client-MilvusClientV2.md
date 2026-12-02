---
title: "MilvusClientV2 | Rust"
slug: /rust/rust/Client-MilvusClientV2
sidebar_label: "MilvusClientV2"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "**ClientV2** 实例表示一个 Rust 客户端，该客户端连接到特定的 Milvus 实例，并公开基于 request/response-based 的 Milvus API。 | Rust"
type: origin
token: shared-Client-MilvusClientV2
displayed_sidebar: rustSidebar

---

# MilvusClientV2

**ClientV2** 实例表示一个 Rust 客户端，该客户端连接到特定的 Milvus 实例，并公开基于 request/response-based 的 Milvus API。

通过 prelude 导入客户端及其入口点：

```rust
use milvus::v2::prelude::*;
```

prelude 会重新导出 `ClientV2`、`ConnectConfig`、`ClientTelemetry`、`MilvusClientV2Session`，以及所有公共请求对象、响应对象和类型对象。

## 构造函数\{#constructor}

```rust
pub async fn new(config: &ConnectConfig) -> Result<Self>
```

创建一个 `ClientV2`，并使用提供的 [`ConnectConfig`](./Client-ConnectConfig) 将其连接。该调用最多等待 `connect_timeout` 指定的时间，直到 Milvus 服务器准备就绪；如果无法连接到服务器，或配置无效（例如，客户端证书没有匹配的密钥），则会失败并返回 `Error`。

```rust
let config = ConnectConfig::new()
    .uri("YOUR_CLUSTER_ENDPOINT")
    .token("YOUR_CLUSTER_TOKEN");
let client = ClientV2::new(&config).await?;
```

## 运行时配置\{#runtime-configuration}

- `pub fn set_rpc_deadline(&self, timeout: Duration)`

    设置独立应用于每次 RPC 尝试的超时。

- `pub fn set_retry_param(&self, retry: RetryConfig)`

    替换后续 RPC 调用所使用的重试策略。

- `pub fn telemetry(&self) -> ClientTelemetry`

    返回共享的客户端侧遥测管理器。请参见 [ClientTelemetry](#clienttelemetry)。

- `pub fn session(&self, cluster_id: impl Into<String>) -> Result<MilvusClientV2Session>`

    **仅 Zilliz Cloud 可用。** 创建一个集群范围的会话视图，绑定到给定的集群标识符。请参见 [MilvusClientV2Session](#milvusclientv2session)。

- `pub async fn use_database(&self, database: impl Into<String>) -> Result<()>`

    选择后续在此客户端及其克隆上执行的操作所使用的 Database。请参见 [UseDatabase](./Database-use_database)。

- `pub fn current_database(&self) -> String`

    返回此客户端当前选择的 Database。

- `pub fn sdk_version(&self) -> &'static str`

    返回编译时 Rust SDK 包版本。请参见 [SDKVersion](./Management-sdk_version)。

## ClientTelemetry\{#clienttelemetry}

一个共享的客户端侧遥测管理器，通过心跳向 Milvus 服务器报告操作指标和错误，并执行服务器推送的命令。

`ClientTelemetry` 由 [ClientV2](./Client-MilvusClientV2) 持有，并通过 `ClientV2::telemetry()` 获取：

```rust
let telemetry = client.telemetry();
```

除非在 [TelemetryConfig](./Client-TelemetryConfig) 中禁用了遥测，否则管理器会在客户端连接时启动心跳任务。使用 `with_client_request_id` 将请求 ID 附加到 future 的 gRPC 元数据：

```rust
let request_id = new_client_request_id();
let resp = with_client_request_id(request_id, async {
    client.search(search_request).await
}).await?;
```

`with_client_request_id` 和 `new_client_request_id` 是自由函数，用于将调用方提供的请求 ID 附加到 future 的 gRPC 元数据：

- `pub async fn with_client_request_id<F>(request_id: impl Into<String>, future: F) -> F::Output`

    使用调用方提供的 `client_request_id` 运行 future。该 ID 必须是非零的 32 字符小写 OpenTelemetry TraceID；格式错误的值将从 gRPC 元数据和遥测错误关联中省略。

- `pub fn new_client_request_id() -> String`

    生成一个非零的小写 32 字符 OpenTelemetry TraceID。

**参数：**

`ClientTelemetry` 不直接构造；它由 `ClientV2` 根据连接配置中的 [TelemetryConfig](./Client-TelemetryConfig) 在内部创建。

**方法：**

- `pub fn client_id(&self) -> &str`

    返回心跳中发送的稳定运行时客户端标识符。

- `pub fn config(&self) -> TelemetryConfig`

    返回当前生效的遥测配置。

- `pub fn is_supported(&self) -> bool`

    报告服务器当前是否尚未被确认会以未实现为由拒绝遥测。

- `pub fn last_heartbeat_error(&self) -> Option<String>`

    返回最近一次尽力而为的心跳失败。

- `pub fn recent_errors(&self, max_count: usize) -> Vec<TelemetryErrorInfo>`

    返回最近的操作错误，最新的在前。每个条目都是一个 `TelemetryErrorInfo`，包含以下成员：

    - **timestamp** (*i64*)

        Unix 时间戳，单位为毫秒。

    - **operation** (*String*)

        规范操作名称。

    - **error_message** (*String*)

        错误文本。

    - **collection** (*String*)

        与该调用关联的 Collection；当该调用与 Collection 无关时为空。

    - **request_id** (*String*)

        与该调用关联的有效 OpenTelemetry TraceID；不存在时为空。

- `pub fn snapshots(&self) -> Vec<TelemetrySnapshot>`

    按时间顺序返回保留的指标快照。每个条目都是一个 `TelemetrySnapshot`，包含以下成员：

    - **timestamp** (*i64*)

        窗口开始时间（含），以 Unix 毫秒为单位。

    - **end_time** (*i64*)

        窗口结束时间（含），以 Unix 毫秒为单位。

    - **metrics** (*Vec&lt;TelemetryOperationMetrics&gt;*)

        在该窗口内捕获的操作指标。每个条目都是一个 `TelemetryOperationMetrics`，包含以下成员：

        - **operation** (*String*)

            规范操作名称。

        - **global** (*TelemetryMetrics*)

            该操作的全局指标。一个 `TelemetryMetrics` 值，包含以下成员：

            - **request_count** (*i64*)

                已完成的逻辑调用数。

            - **success_count** (*i64*)

                成功的逻辑调用数。

            - **error_count** (*i64*)

                失败的逻辑调用数。

            - **avg_latency_ms** (*f64*)

                平均端到端延迟，单位为毫秒。

            - **p99_latency_ms** (*f64*)

                P99 端到端延迟，单位为毫秒。

            - **max_latency_ms** (*f64*)

                最大端到端延迟，单位为毫秒。

        - **collections** (*BTreeMap&lt;String, TelemetryMetrics&gt;*)

            可选的按 Collection 划分的指标，以 Collection 名称作为键；每个值都是如上所述的 `TelemetryMetrics`。

- `pub fn register_command_handler<F>(&self, command_type: impl Into<String>, handler: F)`

    注册或替换自定义命令处理程序，其中 `F: Fn(&ClientTelemetryCommand) -> ClientTelemetryCommandReply + Send + Sync + 'static`。对于 `command_type` 匹配的服务器命令，会调用该处理程序，并返回确认成功或失败的回复。

    `ClientTelemetryCommand` 包含以下成员：

    - **command_id** (*String*)

        服务器分配的命令标识符。

    - **command_type** (*String*)

        自由格式的命令类型。

    - **payload** (*Vec&lt;u8&gt;*)

        原始 JSON 负载。

    - **create_time** (*i64*)

        服务器创建时间戳，单位为 Unix 毫秒。

    - **persistent** (*bool*)

        该命令是否为持久配置。

    - **target_scope** (*String*)

        服务器计算的目标范围。

    该处理程序返回一个 `ClientTelemetryCommandReply`，包含以下成员：

    - **command_id** (*String*)

        正在答复的命令标识符。

    - **success** (*bool*)

        处理是否成功。

    - **error_message** (*String*)

        处理失败时的错误文本。

    - **payload** (*Vec&lt;u8&gt;*)

        原始 JSON 回复负载。

## MilvusClientV2Session\{#milvusclientv2session}

**仅 Zilliz Cloud 可用。**

一个集群范围的 [ClientV2](./Client-MilvusClientV2) 视图，仅公开 DQL 接口。

通过 [`ClientV2::session`](./Client-MilvusClientV2) 创建后，该会话共享父客户端的通道、所选 Database、RPC 设置和缓存，并将每个 DQL 请求路由到目标全局集群标识符。它不公开 Schema、DML 或管理操作。关闭会话会将其标记为已关闭，并使后续每次调用都失败，无论使用的是该会话的哪个克隆。

```rust
let session = client.session("my-cluster-id")?;
```

`ClientV2::session` 在 `cluster_id` 为空时返回 `Error`。

**参数：**

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `cluster_id` | `String` | 每个请求都会路由到的目标全局集群标识符。全局集群连接会选择成员集群来处理请求；当常规服务器不支持集群路由时，会忽略该参数。 |

**方法：**

- `pub fn cluster_id(&self) -> &str`

    返回目标集群标识符。

- `pub async fn search(&self, request: SearchRequest) -> Result<SearchResponse>`

    在目标集群中搜索向量字段。

- `pub async fn hybrid_search(&self, request: HybridSearchRequest) -> Result<SearchResponse>`

    在目标集群中执行结合重排序策略的多个向量搜索。

- `pub async fn query(&self, request: QueryRequest) -> Result<QueryResponse>`

    查询目标集群中的 Entity。

- `pub async fn get(&self, request: GetRequest) -> Result<GetResponse>`

    根据主键值检索目标集群中的 Entity。

- `pub async fn query_iterator(&self, request: QueryIteratorRequest) -> Result<QueryIterator>`

    创建一个绑定到目标集群的查询迭代器。关闭会话还会停止此迭代器的后续分页。

- `pub async fn search_iterator(&self, request: SearchIteratorRequest) -> Result<SearchIterator>`

    创建一个绑定到目标集群的搜索迭代器。关闭会话还会停止此迭代器的后续分页。

- `pub fn close(&self)`

    关闭此会话视图，但不会断开父客户端。此后对该会话的每次调用（包括在关闭前创建的克隆上的调用）都会失败并返回错误。

## 方法索引\{#method-index}

操作按以下类别分组。单击类别页可查看每个操作的请求字段和示例。

- **Client** — 连接和运行时配置。
- [**Database**](./Database-create_database) — Database 生命周期和选择：`use_database`、`current_database`、`create_database`、`drop_database`、`list_databases`、`describe_database`、`alter_database_properties`、`drop_database_properties`。
- **Collection** — Collection 生命周期和 Schema：`create_collection`、`has_collection`、`describe_collection`、`list_collections`、`batch_describe_collections`、`get_collection_stats`、`drop_collection`、`load_collection`、`refresh_load`、`release_collection`、`get_load_state`、`truncate_collection`、`rename_collection`、`describe_replicas`、`alter_collection_properties`、`drop_collection_properties`、`alter_collection_field_properties`、`drop_collection_field_properties`、`add_collection_field`、`add_collection_struct_field`、`drop_collection_field`、`add_collection_function`、`alter_collection_function`、`drop_collection_function`、`add_function_field`、`drop_function_field`。
- [**向量**](./Vector-insert) — DML 和 DQL：`insert`、`upsert`、`delete`、`query`、`get`、`search`、`hybrid_search`、`query_iterator`、`search_iterator`。
- **Partition** — Partition 生命周期：`create_partition`、`drop_partition`、`has_partition`、`list_partitions`、`load_partitions`、`release_partitions`、`get_partition_stats`。
- **索引** — 索引管理：`create_index`、`describe_index`、`drop_index`、`list_indexes`、`alter_index_properties`、`drop_index_properties`。
- [**身份验证**](./Authentication-create_user) — 用户、角色、权限、权限组和行级安全。
- ResourceGroup — 资源组生命周期，节点和副本转移。
- [**快照**](./Snapshots-create_snapshot) — 快照备份、恢复和固定。
- [**管理**](./Management-check_health) — 维护、Compaction、Segment、运行中的请求、服务器版本和运行状况。
- **CDC** — 变更数据捕获复制：`update_replicate_configuration`、`get_replicate_configuration`、`get_replicate_info`、`dump_messages`。
- **别名** — Collection 别名：`create_alias`、`drop_alias`、`alter_alias`、`describe_alias`、`list_aliases`。

## 示例\{#example}

```rust
use milvus::v2::prelude::*;

let config = ConnectConfig::new()
    .uri("YOUR_CLUSTER_ENDPOINT")
    .token("YOUR_CLUSTER_TOKEN");
let client = ClientV2::new(&config).await?;

let schema = CollectionSchema::new()
    .add_field(
        FieldSchema::new()
            .name("id")
            .data_type(DataType::Int64)
            .primary_key(true),
    )
    .add_field(
        FieldSchema::new()
            .name("vector")
            .data_type(DataType::FloatVector)
            .dimension(4),
    );
let request = CreateCollectionRequest::builder()
    .collection_name("books")
    .schema(schema)
    .build()?;
client.create_collection(request).await?;
```
