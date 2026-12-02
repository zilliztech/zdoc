---
title: "MetricType | Rust"
slug: /rust/rust/Management-MetricType
sidebar_label: "MetricType"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "该枚举指定向量索引和搜索所使用的距离或相似度度量。构建索引时，将 `MetricType` 值传给 `IndexParam`，或在搜索请求中传入该值。有效选项取决于向量字段的数据类型。 | Rust"
type: origin
token: shared-Management-MetricType
displayed_sidebar: rustSidebar

---

# MetricType

该枚举指定向量索引和搜索所使用的距离或相似度度量。构建索引时，将 `MetricType` 值传给 `IndexParam`，或在搜索请求中传入该值。有效选项取决于向量字段的数据类型。

```rust
pub enum MetricType {
    Default,
    L2,
    Ip,
    Cosine,
    Hamming,
    Jaccard,
    MhJaccard,
    Bm25,
    MaxSimCosine,
    MaxSimIp,
    MaxSimL2,
    MaxSimJaccard,
    MaxSimHamming,
}
```

**常量：**

- **Default**

    由 Milvus 服务器确定度量类型。此为默认值。

- **L2**

    欧几里得距离；Milvus 返回平方值 `sum((a_i - b_i)^2)`。值越小越相似。

- **Ip**

    内积，`sum(a_i * b_i)`。值越大越相似。

- **Cosine**

    余弦相似度，`cos(a, b)`。值越大越相似。

- **Hamming**

    汉明距离，即两个二进制向量中不同位置的数量。值越小越相似。

- **Jaccard**

    Jaccard 距离，`1 - |A ∩ B| / |A ∪ B|`。值越小越相似。

- **MhJaccard**

    基于二进制 MinHash 签名的 MinHash Jaccard 距离，`1 - estimated similarity`。值越小越相似。

- **Bm25**

    用于在稀疏向量上执行全文搜索的 BM25 相关性分数。

- **MaxSimCosine**

    MaxSim Cosine，用于搜索存储在 array-of-structs 向量字段中的嵌入列表。

- **MaxSimIp**

    MaxSim 内积，用于搜索存储在 array-of-structs 向量字段中的嵌入列表。

- **MaxSimL2**

    MaxSim L2，用于搜索存储在 array-of-structs 向量字段中的嵌入列表。

- **MaxSimJaccard**

    MaxSim Jaccard，用于搜索存储在 array-of-structs 向量字段中的嵌入列表。

- **MaxSimHamming**

    MaxSim Hamming，用于搜索存储在 array-of-structs 向量字段中的嵌入列表。

## 示例\{#example}

```rust
let index = IndexParam::new()
    .field_name("embedding")
    .index_type(IndexType::Hnsw)
    .metric_type(MetricType::Cosine)
    .extra_params(HashMap::from([("M".to_owned(), "16".to_owned())]));
```
