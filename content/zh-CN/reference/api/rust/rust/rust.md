---
title: "Rust SDK 参考 | Cloud"
displayed_sidebar: rustSidebar
slug: /rust
sidebar_label: "概览"
sidebar_position: 6
beta: FALSE
notebook: FALSE
---

# Rust SDK 参考

[milvus-sdk-rust](https://github.com/milvus-io/milvus-sdk-rust) 是适用于 Milvus 和 Zilliz Cloud 的官方 Rust SDK。它提供异步 V2 客户端，用于向量相似性搜索、元数据过滤，以及完整的 Collection、索引和用户管理。

## 功能

- **异步优先客户端** — 使用构建器风格的 `ConnectConfig` 创建 `ClientV2`；操作返回 Rust Future。
- **向量操作** — 相似性搜索、带函数链的混合搜索、重排器和过滤器模板
- **数据管理** — 使用标量过滤器和迭代器执行插入、upsert、删除和查询
- **Schema 灵活性** — 动态字段、结构体字段和用于多租户的函数
- **批量操作** — 使用对象存储、卷和导入作业管理进行服务器端批量导入
- **企业级功能** — RBAC、权限组、快照、Database 和文件资源

## 安装

```bash
cargo add milvus-sdk-rust
```

**要求：** Rust 1.86+

## 快速开始

从集群的 **Connect** 卡片复制公共 Endpoint，并将 API key 或集群凭据用作 token。

```rust
use milvus::v2::prelude::*;

#[tokio::main]
async fn main() -> Result<()> {
    let client = ClientV2::new(
        &ConnectConfig::new()
            .uri("YOUR_CLUSTER_ENDPOINT")
            .token("YOUR_CLUSTER_TOKEN"),
    )
    .await?;

    let collections = client
        .list_collections(ListCollectionsRequest::builder().build()?)
        .await?;
    println!("{:?}", collections);

    Ok(())
}
```

import DocCardList from '@theme/DocCardList';

<DocCardList />
