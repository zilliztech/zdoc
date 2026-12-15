---
title: "MilvusClientV2Session | Rust"
slug: /rust/rust/Client-MilvusClientV2Session
sidebar_label: "MilvusClientV2Session"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "仅公开 DQL 接口的集群级 ClientV2 视图。 | Rust"
type: origin
token: shared-Client-MilvusClientV2Session
displayed_sidebar: rustSidebar

---

import Admonition from '@theme/Admonition';

# MilvusClientV2Session

仅公开 DQL 接口的 [ClientV2](./Client-MilvusClientV2) 集群级视图。

<Admonition type="info" icon="📘" title="Notes">

此类型仅适用于 Zilliz Cloud。

</Admonition>

会话通过 [`ClientV2::session`](./Client-MilvusClientV2) 创建，与父客户端共享通道、所选 Database、RPC 设置和缓存，并将每个 DQL 请求路由到目标全局集群标识符。它不公开 Schema、DML 或管理操作。关闭会话会将其标记为已关闭，并使后续每次调用均失败，无论使用的是该会话的哪个克隆。

```rust
pub fn session(&self, cluster_id: impl Into<String>) -> Result<MilvusClientV2Session>
```

当 `cluster_id` 为空时，`ClientV2::session` 会返回 `Error`。

**参数：**

| Parameter | Type | Description |
| --- | --- | --- |
| `cluster_id` | `String` | 每个请求路由到的目标全局集群标识符。全局集群连接会选择成员集群来处理请求；当常规服务器不支持集群路由时，会忽略此参数。 |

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

    创建绑定到目标集群的查询迭代器。关闭会话还会停止此迭代器的后续分页。

- `pub async fn search_iterator(&self, request: SearchIteratorRequest) -> Result<SearchIterator>`

    创建绑定到目标集群的搜索迭代器。关闭会话还会停止此迭代器的后续分页。

- `pub fn close(&self)`

    关闭此会话视图，但不会断开父客户端。对此会话的后续每次调用（包括在关闭前创建的克隆上的调用）均会失败并报错。

## 示例\{#example}

```rust
use milvus::v2::prelude::*;

let config = ConnectConfig::new()
    .uri("YOUR_CLUSTER_ENDPOINT")
    .token("YOUR_CLUSTER_TOKEN");
let client = ClientV2::new(&config).await?;

let session = client.session("my-cluster-id")?;
```
