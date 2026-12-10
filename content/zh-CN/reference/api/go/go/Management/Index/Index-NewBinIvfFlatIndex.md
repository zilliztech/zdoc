---
title: "NewBinIvfFlatIndex() | Go"
slug: /go/go/Index-NewBinIvfFlatIndex
sidebar_label: "NewBinIvfFlatIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此函数会创建 BIN_IVF_FLAT 索引配置，用于通过倒排文件索引执行二进制向量搜索。 | Go"
type: origin
token: shared-Index-NewBinIvfFlatIndex
displayed_sidebar: goSidebar

---

# NewBinIvfFlatIndex()

此函数会创建 BIN_IVF_FLAT 索引配置，用于通过倒排文件索引执行二进制向量搜索。

```go
func NewBinIvfFlatIndex(metricType MetricType, nlist int) Index
```

**参数：**

- **[metricType](./Management-MetricType)** （*[MetricType](./Management-MetricType)*）

    用于相似性搜索的距离度量类型（例如 Entity 的 COSINE、Entity 的 L2 和 Entity 的 IP）。

- **nlist** （*int*）

    聚类单元（倒排列表）的数量。值越大，搜索速度越快，但召回率越低。典型范围：1 到 65536。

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
idx := index.NewBinIvfFlatIndex(entity.COSINE, 128)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
