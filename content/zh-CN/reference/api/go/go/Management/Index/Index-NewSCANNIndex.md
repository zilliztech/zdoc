---
title: "NewSCANNIndex() | Go"
slug: /go/go/Index-NewSCANNIndex
sidebar_label: "NewSCANNIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此函数会创建一个 SCANN（Scalable Nearest Neighbors）索引配置，用于快速近似搜索。 | Go"
type: origin
token: shared-Index-NewSCANNIndex
displayed_sidebar: goSidebar

---

# NewSCANNIndex()

此函数会创建一个 SCANN（Scalable Nearest Neighbors）索引配置，用于快速近似搜索。

```go
func NewSCANNIndex(metricType MetricType, nlist int, withRawData bool) Index
```

**参数：**

- **[metricType](./Management-MetricType)** （*[MetricType](./Management-MetricType)*）

    用于相似度搜索的距离度量类型（例如，Entity 的 entity.COSINE、Entity 的 entity.L2 和 Entity 的 entity.IP）。

- **nlist** （*int*）

    聚类单元（倒排列表）的数量。值越大，搜索速度越快，但召回率会降低。典型范围为 1 到 65536。

- **withRawData** （*bool*）

    是否在索引旁存储原始向量以进行重排序。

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
idx := index.NewSCANNIndex(entity.COSINE, 128, true)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
