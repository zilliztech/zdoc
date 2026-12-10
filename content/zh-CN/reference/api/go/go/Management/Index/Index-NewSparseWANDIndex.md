---
title: "NewSparseWANDIndex() | Go"
slug: /go/go/Index-NewSparseWANDIndex
sidebar_label: "NewSparseWANDIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此函数使用 Weak-AND 算法为稀疏向量搜索创建 SPARSE_WAND 索引配置。 | Go"
type: origin
token: shared-Index-NewSparseWANDIndex
displayed_sidebar: goSidebar

---

# NewSparseWANDIndex()

此函数使用 Weak-AND 算法为稀疏向量搜索创建 SPARSE_WAND 索引配置。

```go
func NewSparseWANDIndex(metricType MetricType, dropRatio float64) Index
```

**参数：**

- **[metricType](./Management-MetricType)**（*[MetricType](./Management-MetricType)*）

    用于相似性搜索的距离度量类型（例如 Entity.COSINE、Entity.L2 和 Entity.IP）。

- **dropRatio**（*float64*）

    索引期间要丢弃的小向量值所占的比例。范围：[0, 1)。

**返回：**

*[Index](./Index-Index)*

一个索引配置实例。请通过 index 选项将其传递给 `CreateIndex()`。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewSparseWANDIndex(entity.COSINE, 0.2)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
