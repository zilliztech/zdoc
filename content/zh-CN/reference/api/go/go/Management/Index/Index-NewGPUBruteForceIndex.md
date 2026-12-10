---
title: "NewGPUBruteForceIndex() | Go"
slug: /go/go/Index-NewGPUBruteForceIndex
sidebar_label: "NewGPUBruteForceIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此函数创建一个 GPU 暴力穷举索引配置，用于由 GPU 硬件加速的精确搜索。 | Go"
type: origin
token: shared-Index-NewGPUBruteForceIndex
displayed_sidebar: goSidebar

---

# NewGPUBruteForceIndex()

此函数创建一个 GPU 暴力穷举索引配置，用于由 GPU 硬件加速的精确搜索。

```go
func NewGPUBruteForceIndex(metricType MetricType) Index
```

**参数：**

- **[metricType](./Management-MetricType)** （*[MetricType](./Management-MetricType)*）

    用于相似度搜索的距离度量类型（例如 Entity.COSINE、Entity.L2 和 Entity.IP）。

**返回：**

*[Index](./Index-Index)*

索引配置实例。请通过索引选项将其传递给 `CreateIndex()`。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewGPUBruteForceIndex(entity.COSINE)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
