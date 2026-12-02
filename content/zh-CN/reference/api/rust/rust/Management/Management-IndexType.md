---
title: "IndexType | Rust"
slug: /rust/rust/Management-IndexType
sidebar_label: "IndexType"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此枚举用于选择索引算法。调用 `CreateIndexRequest` 时，将 `IndexType` 值传给 `IndexParam`，或在响应中将其传给 `IndexDesc`。有效选项取决于字段的数据类型。 | Rust"
type: origin
token: shared-Management-IndexType
displayed_sidebar: rustSidebar

---

# IndexType

此枚举用于选择索引算法。调用 `CreateIndexRequest` 时，将 `IndexType` 值传给 `IndexParam`，或在响应中将其传给 `IndexDesc`。有效选项取决于字段的数据类型。

```rust
pub enum IndexType {
    Invalid,
    Flat,
    IvfFlat,
    IvfSq8,
    IvfPq,
    Hnsw,
    HnswSq,
    HnswPq,
    HnswPrq,
    DiskAnn,
    AutoIndex,
    Scann,
    IvfRabitq,
    Aisaq,
    GpuIvfFlat,
    GpuIvfPq,
    GpuBruteForce,
    GpuCagra,
    BinFlat,
    BinIvfFlat,
    MinhashLsh,
    Trie,
    Ngram,
    Rtree,
    StlSort,
    Inverted,
    Bitmap,
    SparseInvertedIndex,
    SparseWand,
}
```

**常量：**

- **Invalid**

    未指定或无效的索引类型。这是默认值。

- **Flat**

    暴力穷举精确搜索；不构建索引结构。

- **IvfFlat**

    采用倒排文件索引，在每个簇中扁平存储向量。

- **IvfSq8**

    采用标量量化向量存储的 IVF 索引。

- **IvfPq**

    采用乘积量化向量存储的 IVF 索引。

- **Hnsw**

    用于 ANN 搜索的分层可导航小世界图索引。

- **HnswSq**

    采用标量量化向量存储的 HNSW 索引。

- **HnswPq**

    采用乘积量化向量存储的 HNSW 索引。

- **HnswPrq**

    采用乘积残差量化（PQ + RQ）的 HNSW 索引。

- **DiskAnn**

    基于磁盘的 ANN 索引，将大部分图保存在磁盘上。

- **AutoIndex**

    允许服务器自动选择合适的索引。

- **Scann**

    使用各向异性向量量化并进行重排序的 Scan 索引。

- **IvfRabitq**

    采用范围近似二值量化的 IVF 索引。

- **Aisaq**

    用于磁盘上高召回率 ANN 搜索的自适应索引。

- **GpuIvfFlat**

    GPU 加速的 IVF 扁平索引。

- **GpuIvfPq**

    GPU 加速的 IVF 乘积量化索引。

- **GpuBruteForce**

    GPU 暴力穷举精确搜索。

- **GpuCagra**

    GPU 加速的 CAGRA 图索引。

- **BinFlat**

    用于二值向量的精确搜索索引。

- **BinIvfFlat**

    用于二值向量的 IVF 索引。

- **MinhashLsh**

    用于集合相似度搜索的 MinHash LSH 索引。

- **Trie**

    用于字符串过滤的 Trie 索引。

- **Ngram**

    用于字符串匹配的 N-gram 索引。

- **Rtree**

    用于空间查询的 R-tree 索引。

- **StlSort**

    基于标量值的排序列表索引。

- **Inverted**

    基于标量值的倒排索引，用于高效过滤。

- **Bitmap**

    基于标量值的位图索引，用于高效过滤。

- **SparseInvertedIndex**

    基于稀疏向量维度的倒排索引。

- **SparseWand**

    用于稀疏向量排序的 Sparse-WAND 索引。自 Milvus 2.5.4 起已弃用；请改用 `SparseInvertedIndex` 上的 `inverted_index_algo: DAAT_WAND`。

## 示例\{#example}

```rust
let index = IndexParam::new()
    .field_name("embedding")
    .index_type(IndexType::Hnsw)
    .metric_type(MetricType::Cosine)
    .extra_params(HashMap::from([("M".to_owned(), "16".to_owned())]));
```
