---
title: "NewHNSWPRQIndex() | Go"
slug: /go/go/Index-NewHNSWPRQIndex
sidebar_label: "NewHNSWPRQIndex()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会创建采用乘积残差量化（HNSWPRQ）的 HNSW 索引配置，并使用残差量化阶段细化压缩后的距离。 | Go"
type: docx
token: NBFFdeNtcoQFP4xUj3vccXWGnJe
sidebar_position: 30
keywords: 
  - Zilliz 向量 Database
  - Zilliz Database
  - 非结构化数据
  - 向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - NewHNSWPRQIndex
  - gov230
displayed_sidebar: goSidebar

---

# NewHNSWPRQIndex()

此函数会创建 HNSW_PRQ 索引配置，其中的向量使用乘积残差量化器进行量化，以减少内存占用。

```go
func NewHNSWPRQIndex(metricType MetricType, m int, efConstruction int, pqM int, nrq int, nbits int) *hnswPRQIndex
```

**参数：**

- **[metricType](./Management-MetricType)**（*[MetricType](./Management-MetricType)*）

    用于相似度搜索的距离度量类型（例如 Entity 的 entity.COSINE、Entity 的 entity.L2 和 Entity 的 entity.IP）。

- **m**（*int*）

    每个元素的双向链接数量。值越高，召回率越高，但内存占用也会增加。典型范围为 4 到 64。

- **efConstruction**（*int*）

    索引构建期间动态候选列表的大小。值越高，索引质量越好，但构建时间也会变长。典型范围为 8 到 512。

- **pqM**（*int*）

    拆分数量（服务器默认值为 2）。

- **nrq**（*int*）

    残差量化器的数量，范围为 [1, 16]（服务器默认值为 2）。

- **nbits**（*int*）

    每个子量化器的位数，范围为 [1, 24]（服务器默认值为 8）。

**返回：**

*[Index](./Index-Index)*

索引配置实例。通过索引选项将其传递给 `CreateIndex()`。

**构建器方法：**

- `WithRefineType(refineType string) *hnswPRQIndex`

    启用细化索引并设置其精度。Knowhere 接受 sq4u、sq6、sq8、fp16、bf16、fp32 和 flat。细化索引会将全精度向量与量化后的向量一并保留，并使用这些向量重新排序。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewHNSWPRQIndex(entity.COSINE, 16, 200, 2, 2, 8)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
