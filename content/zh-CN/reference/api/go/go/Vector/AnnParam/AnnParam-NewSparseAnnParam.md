---
title: "NewSparseAnnParam() | Go"
slug: /go/go/AnnParam-NewSparseAnnParam
sidebar_label: "NewSparseAnnParam()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此函数为稀疏向量索引创建 ANN 搜索参数集。 | Go"
type: origin
token: shared-AnnParam-NewSparseAnnParam
displayed_sidebar: goSidebar

---

# NewSparseAnnParam()

此函数为稀疏向量索引创建 ANN 搜索参数集。

```go
func NewSparseAnnParam() sparseAnnParam
```

**返回：**

*[AnnParam](./AnnParam-AnnParam)*

ANN 搜索参数实例。通过 `WithAnnParam()` 将其传递给搜索选项。

**构建器方法：**

- `WithDropRatio(dropRatio float64)`

    设置搜索期间丢弃的低分条目的比例。

- `WithSearchAlgo(algo string)`

    设置稀疏搜索算法。

- `WithRefineFactor(refineFactor int)`

    设置相较于请求数量额外细化的候选数量。

- `WithDimMaxScoreRatio(ratio float64)`

    设置用于筛选候选条目的维度最高分比例。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create ANN search parameters
param := index.NewSparseAnnParam()

// Use with a search option
option := milvusclient.NewSearchOption("collection_name", limit, vectors).
    WithAnnParam(param)
```
