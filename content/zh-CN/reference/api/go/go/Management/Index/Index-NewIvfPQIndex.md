---
title: "NewIvfPQIndex() | Go"
slug: /go/go/Index-NewIvfPQIndex
sidebar_label: "NewIvfPQIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此函数创建一个 IVF_PQ 索引配置，将聚类与乘积量化相结合，以实现内存高效的搜索。 | Go"
type: origin
token: shared-Index-NewIvfPQIndex
displayed_sidebar: goSidebar

---

# NewIvfPQIndex()

此函数创建一个 IVF_PQ 索引配置，将聚类与乘积量化相结合，以实现内存高效的搜索。

```go
func NewIvfPQIndex(metricType MetricType, nlist int, m int, nbits int) Index
```

**参数：**

- **[metricType](./Management-MetricType)** （*[MetricType](./Management-MetricType)*）

    用于相似性搜索的距离度量类型（例如 Entity.COSINE、Entity.L2 和 Entity.IP）。

- **nlist** （*int*）

    聚类单元（倒排列表）的数量。较高的值会加快搜索速度，但会降低召回率。典型范围为 1 到 65,536。

- **m** （*int*）

    m。

- **nbits** （*int*）

    用于乘积量化编码的位数。通常为 8。

**返回：**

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
idx := index.NewIvfPQIndex(entity.COSINE, 128, 4, 8)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
