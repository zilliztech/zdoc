---
title: "NewGPUIVPPQIndex() | Go"
slug: /go/go/Index-NewGPUIVPPQIndex
sidebar_label: "NewGPUIVPPQIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此函数创建一个 GPU IVF_PQ 索引配置，用于通过乘积量化进行 GPU 加速搜索。 | Go"
type: origin
token: shared-Index-NewGPUIVPPQIndex
displayed_sidebar: goSidebar

---

# NewGPUIVPPQIndex()

此函数创建一个 GPU IVF_PQ 索引配置，用于通过乘积量化进行 GPU 加速搜索。

```go
func NewGPUIVPPQIndex(metricType MetricType) Index
```

**参数：**

- **[metricType](./Management-MetricType)** （*[MetricType](./Management-MetricType)*）

    用于相似度搜索的距离度量类型（例如 Entity.COSINE、Entity.L2 和 Entity.IP）。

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
idx := index.NewGPUIVPPQIndex(entity.COSINE)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
