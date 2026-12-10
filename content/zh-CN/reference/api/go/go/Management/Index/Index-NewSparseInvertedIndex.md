---
title: "NewSparseInvertedIndex() | Go"
slug: /go/go/Index-NewSparseInvertedIndex
sidebar_label: "NewSparseInvertedIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此函数使用倒排索引结构为稀疏向量搜索创建 SPARSE_INVERTED_INDEX 配置。 | Go"
type: origin
token: shared-Index-NewSparseInvertedIndex
displayed_sidebar: goSidebar

---

# NewSparseInvertedIndex()

此函数使用倒排索引结构为稀疏向量搜索创建 SPARSE_INVERTED_INDEX 配置。

```go
func NewSparseInvertedIndex(metricType MetricType, dropRatio float64) Index
```

**参数：**

- **[metricType](./Management-MetricType)** (*[MetricType](./Management-MetricType)*)

    用于相似度搜索的距离度量类型（例如 Entity.COSINE、Entity.L2 和 Entity.IP）。

- **dropRatio** (*float64*)

    在索引期间丢弃较小向量值的比例。范围：[0, 1)。

**返回值：**

*[Index](./Index-Index)*

一个索引配置实例。通过索引选项将其传递给 `CreateIndex()`。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewSparseInvertedIndex(entity.COSINE, 0.2)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
