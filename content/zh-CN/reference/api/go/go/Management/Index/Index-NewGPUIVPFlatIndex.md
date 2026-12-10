---
title: "NewGPUIVPFlatIndex() | Go"
slug: /go/go/Index-NewGPUIVPFlatIndex
sidebar_label: "NewGPUIVPFlatIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此函数为 GPU 加速的近似搜索创建 GPU IVF_FLAT 索引配置。 | Go"
type: origin
token: shared-Index-NewGPUIVPFlatIndex
displayed_sidebar: goSidebar

---

# NewGPUIVPFlatIndex()

此函数为 GPU 加速的近似搜索创建 GPU IVF_FLAT 索引配置。

```go
func NewGPUIVPFlatIndex(metricType MetricType) Index
```

**参数：**

- **[metricType](./Management-MetricType)** (*[MetricType](./Management-MetricType)*)

    用于相似度搜索的距离度量类型（例如 Entity.COSINE、Entity.L2 和 Entity.IP）。

**返回：**

*[Index](./Index-Index)*

索引配置实例。通过索引选项将其传递给 `CreateIndex()`。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewGPUIVPFlatIndex(entity.COSINE)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
