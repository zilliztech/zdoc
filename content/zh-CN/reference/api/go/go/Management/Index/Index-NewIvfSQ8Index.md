---
title: "NewIvfSQ8Index() | Go"
slug: /go/go/Index-NewIvfSQ8Index
sidebar_label: "NewIvfSQ8Index()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此函数创建一个 IVF_SQ8 索引配置，该配置使用 8 位标量量化来减少内存占用。 | Go"
type: origin
token: shared-Index-NewIvfSQ8Index
displayed_sidebar: goSidebar

---

# NewIvfSQ8Index()

此函数创建一个 IVF_SQ8 索引配置，该配置使用 8 位标量量化来减少内存占用。

```go
func NewIvfSQ8Index(metricType MetricType, nlist int) Index
```

**参数：**

- **[metricType](./Management-MetricType)**（*[MetricType](./Management-MetricType)*）

    用于相似性搜索的距离度量类型（例如 Entity.COSINE、Entity.L2 和 Entity.IP）。

- **nlist**（*int*）

    聚类单元（倒排列表）的数量。值越大，搜索速度越快，但召回率越低。典型范围：1 到 65,536。

**返回：**

*[Index](./Index-Index)*

一个索引配置实例。通过索引选项将此实例传递给 `CreateIndex()`。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewIvfSQ8Index(entity.COSINE, 128)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
