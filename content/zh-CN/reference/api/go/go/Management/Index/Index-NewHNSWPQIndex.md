---
title: "NewHNSWPQIndex() | Go"
slug: /go/go/Index-NewHNSWPQIndex
sidebar_label: "NewHNSWPQIndex()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作创建一个采用乘积量化（HNSWPQ）的 HNSW 索引配置，在 HNSW 图之上使用乘积量化来压缩向量。 | Go"
type: docx
token: CSCNdLVEGoURMaxD9iXcw11onhE
sidebar_position: 29
keywords: 
  - Chroma 向量 Database
  - NLP 搜索
  - LLM 幻觉
  - 多模态搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - NewHNSWPQIndex
  - gov230
displayed_sidebar: goSidebar

---

# NewHNSWPQIndex()

此函数创建一个 HNSW_PQ 索引配置，其向量经过乘积量化，以减少内存占用。

```go
func NewHNSWPQIndex(metricType MetricType, m int, efConstruction int, pqM int, nbits int) *hnswPQIndex
```

**参数：**

- **[metricType](./Management-MetricType)**（*[MetricType](./Management-MetricType)*）

    用于相似度搜索的距离度量类型（例如 Entity 的 entity.COSINE、Entity 的 entity.L2 和 Entity 的 entity.IP）。

- **m**（*int*）

    每个元素的双向链接数量。值越高，召回率越高，但内存占用也会增加。典型范围为 4 到 64。

- **efConstruction**（*int*）

    索引构建期间动态候选列表的大小。值越高，索引质量越好，但构建时间也会变长。典型范围为 8 到 512。

- **pqM**（*int*）

    PQ 子量化器的数量（服务器默认值为 32）。

- **nbits**（*int*）

    每个子量化器的位数，范围为 [1, 24]（服务器默认值为 8）。

**返回：**

*[Index](./Index-Index)*

一个索引配置实例。通过索引选项将其传递给 `CreateIndex()`。

**构建器方法：**

- `WithRefineType(refineType string) *hnswPQIndex`

    启用精排索引并设置其精度。Knowhere 支持 sq4u / sq6 / sq8 / fp16 / bf16 / fp32 / flat。精排索引会将全精度向量与量化后的向量一并保留，并使用这些向量重新排序。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewHNSWPQIndex(entity.COSINE, 16, 200, 32, 8)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
