---
title: "NewGPUCagraIndex() | Go"
slug: /go/go/Index-NewGPUCagraIndex
sidebar_label: "NewGPUCagraIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此函数为基于图的高性能 GPU 搜索创建 GPU CAGRA 索引配置。 | Go"
type: origin
token: shared-Index-NewGPUCagraIndex
displayed_sidebar: goSidebar

---

# NewGPUCagraIndex()

此函数为基于图的高性能 GPU 搜索创建 GPU CAGRA 索引配置。

```go
func NewGPUCagraIndex(metricType MetricType, intermediateGraphDegree, graphDegree int, ) Index
```

**参数：**

- **[metricType](./Management-MetricType)** （*[MetricType](./Management-MetricType)*）

    用于相似度搜索的距离度量类型（例如 Entity.COSINE、Entity.L2 和 Entity.IP）。

- **intermediateGraphDegree** （*int*）

    在 CAGRA 构建过程中中间图的度。

- **graphDegree** （*int*）

    最终图的度。值越低，占用的内存越少；值越高，召回率越高。

**返回：**

*[Index](./Index-Index)*

一个索引配置实例。请通过索引选项将其传递给 `CreateIndex()`。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewGPUCagraIndex(entity.COSINE, 128, 64)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
