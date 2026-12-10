---
title: "NewSCANNAnnParam() | Go"
slug: /go/go/AnnParam-NewSCANNAnnParam
sidebar_label: "NewSCANNAnnParam()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此函数为 SCANN 索引创建一个 ANN 搜索参数集，nprobe 和 reorder_k 值可配置。 | Go"
type: origin
token: shared-AnnParam-NewSCANNAnnParam
displayed_sidebar: goSidebar

---

# NewSCANNAnnParam()

此函数为 SCANN 索引创建一个 ANN 搜索参数集，nprobe 和 reorder_k 值可配置。

```go
func NewSCANNAnnParam(nprobe int, reorderK int) scannAnnParam
```

**参数：**

- **nprobe**（*int*）

    要搜索的集群数。较高的值可提高召回率，但会增加延迟。

- **reorderK**（*int*）

    使用原始向量进行重排序的候选数量。必须大于或等于 topK。

**返回：**

*[AnnParam](./AnnParam-AnnParam)*

一个 ANN 搜索参数实例。通过 `WithAnnParam()` 将其传递给搜索选项。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create ANN search parameters
param := index.NewSCANNAnnParam(10, 10)

// Use with a search option
option := milvusclient.NewSearchOption("collection_name", limit, vectors).
    WithAnnParam(param)
```
