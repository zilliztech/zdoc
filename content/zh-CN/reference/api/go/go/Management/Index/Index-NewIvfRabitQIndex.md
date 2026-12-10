---
title: "NewIvfRabitQIndex() | Go"
slug: /go/go/Index-NewIvfRabitQIndex
sidebar_label: "NewIvfRabitQIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此函数创建一个 IVF_RABITQ 索引配置，该配置使用 RaBitQ 量化实现高效的向量压缩。 | Go"
type: origin
token: shared-Index-NewIvfRabitQIndex
displayed_sidebar: goSidebar

---

# NewIvfRabitQIndex()

此函数创建一个 IVF_RABITQ 索引配置，该配置使用 RaBitQ 量化实现高效的向量压缩。

```go
func NewIvfRabitQIndex(metricType MetricType, nlist int) *ivfRabitQIndex
```

**参数：**

- **[metricType](./Management-MetricType)** (*[MetricType](./Management-MetricType)*)

    用于相似性搜索的距离度量类型（例如 Entity.COSINE、Entity.L2 和 Entity.IP）。

- **nlist** (*int*)

    集群单元（倒排列表）的数量。值越大，搜索速度越快，但召回率越低。典型范围为 1 到 65,536。

**返回：**

*[Index](./Index-Index)*

一个索引配置实例。通过索引选项将其传递给 `CreateIndex()`。

**构建器方法：**

- `WithRbqBits(rbqBits int)`

    设置用于 RaBitQ 量化的位数。

- `WithRefineType(refineType string)`

    启用 refine 索引并设置其精度。Knowhere 接受 sq4u / sq6 / sq8 / fp16 / bf16 / fp32 / flat。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewIvfRabitQIndex(entity.COSINE, 128)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
