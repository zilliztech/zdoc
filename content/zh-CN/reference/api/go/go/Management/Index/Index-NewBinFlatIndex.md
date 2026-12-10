---
title: "NewBinFlatIndex() | Go"
slug: /go/go/Index-NewBinFlatIndex
sidebar_label: "NewBinFlatIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此函数为二进制向量上的精确最近邻搜索创建 BIN_FLAT 索引配置。 | Go"
type: origin
token: shared-Index-NewBinFlatIndex
displayed_sidebar: goSidebar

---

# NewBinFlatIndex()

此函数为二进制向量上的精确最近邻搜索创建 BIN_FLAT 索引配置。

```go
func NewBinFlatIndex(metricType MetricType) Index
```

**参数：**

- **[metricType](./Management-MetricType)**（*[MetricType](./Management-MetricType)*）

    用于相似度搜索的距离度量类型（例如 Entity.COSINE、Entity.L2 和 Entity.IP）。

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
idx := index.NewBinFlatIndex(entity.COSINE)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
