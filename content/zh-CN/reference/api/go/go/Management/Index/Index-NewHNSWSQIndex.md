---
title: "NewHNSWSQIndex() | Go"
slug: /go/go/Index-NewHNSWSQIndex
sidebar_label: "NewHNSWSQIndex()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会创建一个采用标量量化（HNSWSQ）的 HNSW 索引配置，在 HNSW 图的基础上通过标量量化压缩 Entity 的向量。 | Go"
type: docx
token: DF4UdECmLoD4mkxNi8scrntlnmf
sidebar_position: 31
keywords: 
  - 向量存储
  - 开源向量 Database
  - 向量索引
  - 开源向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - NewHNSWSQIndex
  - gov230
displayed_sidebar: goSidebar

---

# NewHNSWSQIndex()

此函数会创建一个 HNSW_SQ 索引配置，对其中的 Entity 向量进行标量量化以减少内存用量。`sqType` 用于选择量化器。

```go
func NewHNSWSQIndex(metricType MetricType, m int, efConstruction int, sqType string) *hnswSQIndex
```

**参数：**

- **[metricType](./Management-MetricType)** (*[MetricType](./Management-MetricType)*)

    用于 Entity 相似性搜索的距离度量类型（例如 entity.COSINE、entity.L2 和 entity.IP）。

- **m** (*int*)

    每个元素的双向链接数量。值越大，召回率越高，但内存用量也越大。典型范围为 4 到 64。

- **efConstruction** (*int*)

    索引构建期间动态候选列表的大小。值越大，索引质量越高，但构建速度越慢。典型范围为 8 到 512。

- **sqType** (*string*)

    标量量化器。Knowhere 接受 sq4u、sq6、sq8、fp16 和 bf16；默认值为 SQ8。

**返回：**

*[Index](./Index-Index)*

该函数返回一个索引配置实例。请通过索引选项将其传递给 `CreateIndex()`。

**构建器方法：**

- `WithRefineType(refineType string) *hnswSQIndex`

    启用细化索引并设置其精度。Knowhere 接受 sq4u、sq6、sq8、fp16、bf16、fp32 和 flat。细化索引会将全精度向量与量化向量一并保留，并使用这些向量重新排序。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewHNSWSQIndex(entity.COSINE, 16, 200, "sq8")

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
