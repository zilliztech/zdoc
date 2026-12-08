---
title: "IndexType | C++"
slug: /cpp/cpp/Management-IndexType
sidebar_label: "IndexType"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此枚举用于选择索引算法。调用 `CreateIndex()` 时，请向 `IndexDesc` 传递一个 `IndexType` 值。有效选项取决于字段的数据类型。 | C++"
type: docx
token: WiGbdKAIsoACkixKYHqcVz41npf
sidebar_position: 14
keywords: 
  - 向量 Database 教程
  - 向量 Database 如何工作
  - 向量 Database 对比
  - openai 向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - IndexType
  - cppv30
displayed_sidebar: cppSidebar

---

# IndexType

此枚举用于选择索引算法。调用 `CreateIndex()` 时，请向 `IndexDesc` 传递一个 `IndexType` 值。有效选项取决于字段的数据类型。

```cpp
enum class IndexType {
    INVALID = 0,
    // Dense float — CPU
    FLAT = 1, IVF_FLAT = 2, IVF_SQ8 = 3, IVF_PQ = 4,
    HNSW = 5, DISKANN = 6, AUTOINDEX = 7, SCANN = 8,
    HNSW_SQ = 9, HNSW_PQ = 10, HNSW_PRQ = 11, IVF_RABITQ = 12,
    AISAQ = 13,
    // Dense float — GPU
    GPU_IVF_FLAT = 201, GPU_IVF_PQ = 202,
    GPU_BRUTE_FORCE = 203, GPU_CAGRA = 204,
    // Binary vectors
    BIN_FLAT = 1001, BIN_IVF_FLAT = 1002, MINHASH_LSH = 1003,
    // Scalar fields
    TRIE = 1101, STL_SORT = 1102, INVERTED = 1103,
    BITMAP = 1104, NGRAM = 1105, FMINDEX = 1106,
    // Sparse vectors
    SPARSE_INVERTED_INDEX = 1201, SPARSE_WAND = 1202,
    // Geometry
    RTREE = 1301,
};
```

**常量：**

*稠密浮点向量 — CPU（`FLOAT_VECTOR`、`FLOAT16_VECTOR`、`BFLOAT16_VECTOR`、`INT8_VECTOR`）：*

- **FLAT** (1)

    暴力穷举精确搜索。召回率为 100%；无需训练。最适合小型数据集（少于 100 万个向量）。

- **IVF_FLAT** (2)

    倒排文件索引。将向量聚类到 `nlist` 个桶中，并搜索最接近的 `nprobe` 个桶。额外参数：`nlist`（必需）。

- **IVF_SQ8** (3)

    采用标量量化（int8）的 IVF。比 `IVF_FLAT` 占用更少内存，但召回率略有下降。额外参数：`nlist`（必需）。

- **IVF_PQ** (4)

    采用乘积量化的 IVF。压缩比最高。额外参数：`nlist`、`m` 和 `nbits`。

- **HNSW** (5)

    分层可导航小世界图。在内存数据集上，它在速度和召回率之间取得了最佳平衡。额外参数：`M`（必需）、`efConstruction`（必需）。

- **DISKANN** (6)

    基于磁盘的 ANN 索引，适用于无法全部装入 RAM 的大型数据集。内存占用低，召回效果良好。

- **AUTOINDEX** (7)

    Milvus 会根据数据自动选择最佳索引类型和参数。推荐用于快速开始。

- **SCANN** (8)

    ScaNN（可扩展最近邻）算法。具有较高的召回率，速度也颇具竞争力。

- **HNSW_SQ** (9)

    采用标量量化的 HNSW。与 `HNSW` 相比可减少内存占用，且召回率损失极小。

- **HNSW_PQ** (10)

    采用乘积量化的 HNSW。进一步降低内存占用，但会牺牲一定的召回率。

- **HNSW_PRQ** (11)

    采用乘积残差量化的 HNSW。在 HNSW 的量化变体中召回率最佳。

- **IVF_RABITQ** (12)

    采用 RaBitQ 二值量化的 IVF。内存占用极低；召回率具有竞争力。

- **AISAQ** (13)

    IVF 风格的 ANN 索引，旨在实现经济高效的存储和高召回率。额外参数：`nlist`。

*稠密浮点向量 — GPU：*

- **GPU_IVF_FLAT** (201)

    GPU 加速的 `IVF_FLAT`。需要配备 CUDA 的 NVIDIA GPU。

- **GPU_IVF_PQ** (202)

    GPU 加速的 `IVF_PQ`。GPU 上内存占用最低。

- **GPU_BRUTE_FORCE** (203)

    GPU 暴力穷举精确搜索。召回率为 100%；是在 GPU 上执行小批量查询的最快选择。

- **GPU_CAGRA** (204)

    GPU CAGRA 图索引。在 GPU 上具有最高查询吞吐量；最适合大规模 GPU 工作负载。

*二值向量（`BINARY_VECTOR`）：*

- **BIN_FLAT** (1001)

    针对二值向量的暴力穷举精确搜索。

- **BIN_IVF_FLAT** (1002)

    针对二值向量的 IVF 精确搜索。额外参数：`nlist`。

- **MINHASH_LSH** (1003)

    基于 MinHash 的 LSH 索引。专为二值向量上的 Jaccard 相似度而设计。

*标量字段（INT*、FLOAT、DOUBLE、VARCHAR、BOOL、ARRAY）：*

- **TRIE** (1101)

    前缀树索引。**仅适用于 VARCHAR。** 支持前缀过滤；在字符串等值查询和前缀查询中速度最快。

- **STL_SORT** (1102)

    排序数组索引。**仅适用于数值标量字段。** 最适合低基数数值字段上的范围查询。

- **INVERTED** (1103)

    倒排索引。支持除 JSON 外的所有标量类型。是一种类型覆盖范围最广的通用标量索引。

- **BITMAP** (1104)

    位图索引。支持除 JSON、FLOAT 和 DOUBLE 外的所有标量类型。最适合低基数字段（例如状态码、类似布尔值的整数）。

- **NGRAM** (1105)

    N-gram 索引。**仅适用于 VARCHAR 或 JSON 路径。** 支持快速的中缀查询（`LIKE '%keyword%'`）和分词文本搜索。

- **FMINDEX** (1106)

    用于 `TEXT` 和 `VARCHAR` 字段全文搜索的 FM（频率矩阵）索引。

*稀疏向量（`SPARSE_FLOAT_VECTOR`）：*

- **SPARSE_INVERTED_INDEX** (1201)

    用于稀疏浮点向量的倒排索引。召回率最高；是稀疏向量的推荐默认选项。

- **SPARSE_WAND** (1202)

    用于稀疏向量的弱 AND（WAND）算法。对于大型结果集，其速度比 `SPARSE_INVERTED_INDEX` 更快，但召回率会略有下降。

*几何（`GEOMETRY`）：*

- **RTREE** (1301)

    用于几何字段的 R-tree 索引。支持快速空间过滤。

*内部：*

- **INVALID** (0)

    未初始化；请勿直接使用。

## 示例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
#include <milvus/types/IndexType.h>
using namespace milvus;

auto client = MilvusClientV2::Create();
client->Connect(ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));

// HNSW for float vector (most common choice)
IndexParam idx_hnsw("vec", "vec_idx", IndexType::HNSW, MetricType::COSINE);
idx_hnsw.AddExtraParam("M", "16");
idx_hnsw.AddExtraParam("efConstruction", "200");

// INVERTED for a VARCHAR scalar field
IndexParam idx_inv("name", "name_idx", IndexType::INVERTED);

// SPARSE_INVERTED_INDEX for full-text search
IndexParam idx_sparse("sparse_vec", "sparse_idx",
                     IndexType::SPARSE_INVERTED_INDEX, MetricType::BM25);

client->CreateIndex(
    CreateIndexRequest()
        .WithCollectionName("my_collection")
        .WithSync(true)
        .AddIndexParam(std::move(idx_hnsw))
        .AddIndexParam(std::move(idx_inv))
        .AddIndexParam(std::move(idx_sparse)));
```
