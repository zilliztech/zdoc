---
title: "NewMinHashLSHAnnParam() | Go"
slug: /go/go/AnnParam-NewMinHashLSHAnnParam
sidebar_label: "NewMinHashLSHAnnParam()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此函数为 MinHash LSH 索引创建 ANN 搜索参数集。 | Go"
type: origin
token: shared-AnnParam-NewMinHashLSHAnnParam
displayed_sidebar: goSidebar

---

# NewMinHashLSHAnnParam()

此函数为 MinHash LSH 索引创建 ANN 搜索参数集。

```go
func NewMinHashLSHAnnParam() *minHashLSHAnnParam
```

**返回：**

*[AnnParam](./AnnParam-AnnParam)*

一个 ANN 搜索参数实例。通过 `WithAnnParam()` 将其传递给搜索选项。

**构建器方法：**

- `WithSearchWithJACCARD(searchWithJACCARD bool)`

    设置搜索是否使用 Jaccard 相似度。

- `WithRefineK(refineK int)`

    设置 refine 索引重新排序的候选数量。仅对使用 `WithRawData` 构建的索引有用。

- `WithBatchSearch(batchSearch bool)`

    设置是否使用批量搜索。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create ANN search parameters
param := index.NewMinHashLSHAnnParam()

// Use with a search option
option := milvusclient.NewSearchOption("collection_name", limit, vectors).
    WithAnnParam(param)
```
