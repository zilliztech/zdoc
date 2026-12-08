---
title: "MetricType | C++"
slug: /cpp/cpp/Management-MetricType
sidebar_label: "MetricType"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此枚举指定用于比较向量的距离度量。创建索引时，请将 `MetricType` 值传递给 `IndexDesc`；运行搜索时，请将其传递给搜索请求参数。可用选项取决于向量字段的数据类型。 | C++"
type: docx
token: Fh1mdjyzRo7LanxIvHqcF9ihnLb
sidebar_position: 19
keywords: 
  - Faiss
  - 视频搜索
  - AI 幻觉
  - AI Agent
  - zilliz
  - zilliz cloud
  - cloud
  - MetricType
  - cppv30
displayed_sidebar: cppSidebar

---

# MetricType

该枚举用于指定比较向量时使用的距离度量。创建索引时，请将 `MetricType` 值传递给 `IndexDesc`；运行搜索时，请将其传递给搜索请求参数。可用选项取决于向量字段的数据类型。

```cpp
enum class MetricType {
    INVALID = 0,   // synonym: DEFAULT
    DEFAULT = 0,
    L2 = 1,
    IP = 2,
    COSINE = 3,
    HAMMING = 101,
    JACCARD = 102,
    MHJACCARD = 103,
    BM25 = 201,
    MAX_SIM_COSINE = 301,
    MAX_SIM_IP = 302,
    MAX_SIM_L2 = 303,
    MAX_SIM_JACCARD = 401,
    MAX_SIM_HAMMING = 402,
};
```

**常量：**

*稠密浮点向量（`FLOAT_VECTOR`、`FLOAT16_VECTOR`、`BFLOAT16_VECTOR`、`INT8_VECTOR`）：*

- **L2** (1)

    欧几里得距离。值越小表示越相似。向量未归一化时使用。

- **IP** (2)

    内积（点积）。值越大表示越相似。与预先归一化（单位长度）的向量配合使用；此时在数值上等同于余弦相似度。

- **COSINE** (3)

    余弦相似度（范围为 −1 到 1）。值越大表示越相似。当向量可能未归一化时，相比 `IP` 更推荐使用此度量，因为 Milvus 会在内部对其进行归一化。

*二值向量（`BINARY_VECTOR`）：*

- **HAMMING** (101)

    两个向量之间不同的位位置数量（XOR 的 popcount）。值越低表示越相似。

- **JACCARD** (102)

    Jaccard 距离：两个向量中恰好只有一个向量置位的位位置所占的比例。值越低表示越相似。对于稀疏的集合成员关系向量，建议优先使用。

- **MHJACCARD** (103)

    用于二值向量的改进型 Hamming–Jaccard 混合距离。

*稀疏向量（`SPARSE_FLOAT_VECTOR`）：*

- **BM25** (201)

    用于全文搜索的 BM25 相关性分数。仅对由 BM25 内置函数生成的稀疏向量有效。分数越大表示越相关。

*Struct 字段（多向量 — `STRUCT`）：*

- **MAX_SIM_COSINE** (301)

    Struct 字段中所有子向量的最大余弦相似度。

- **MAX_SIM_IP** (302)

    Struct 字段中所有子向量的最大内积。

- **MAX_SIM_L2** (303)

    Struct 字段中所有子向量的最小 L2 距离（最大 L2 相似度）。

- **MAX_SIM_JACCARD** (401)

    Struct 字段中所有二值子向量的最大 Jaccard 相似度。

- **MAX_SIM_HAMMING** (402)

    Struct 字段中所有二值子向量的最大 Hamming 相似度。

*特殊值：*

- **INVALID** (0)

    未显式设置；服务器会根据字段数据类型自动确定度量类型。标量字段索引无需设置。

- **DEFAULT** (0)

    `INVALID` 的同义词；服务器会根据字段数据类型自动确定度量类型。

## 示例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
#include <milvus/MilvusClientV2.h>
#include <milvus/types/MetricType.h>
using namespace milvus;

auto client = MilvusClientV2::Create();
client->Connect(ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));

// Float vector: cosine similarity (recommended for unnormalized embeddings)
IndexParam idx_float("vec", "vec_idx", IndexType::HNSW, MetricType::COSINE);
idx_float.AddExtraParam("M", "16");
idx_float.AddExtraParam("efConstruction", "200");

// Binary vector: Hamming distance
IndexParam idx_bin("bin_vec", "bin_idx", IndexType::BIN_FLAT, MetricType::HAMMING);

// Sparse vector: BM25 for full-text search
IndexParam idx_sparse("sparse_vec", "sparse_idx",
                     IndexType::SPARSE_INVERTED_INDEX, MetricType::BM25);

client->CreateIndex(
    CreateIndexRequest()
        .WithCollectionName("my_collection")
        .WithSync(true)
        .AddIndexParam(std::move(idx_float))
        .AddIndexParam(std::move(idx_bin))
        .AddIndexParam(std::move(idx_sparse)));
```
