---
title: "NewHNSWAnnParam() | Go"
slug: /go/go/AnnParam-NewHNSWAnnParam
sidebar_label: "NewHNSWAnnParam()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此函数为 HNSW 索引创建一个 ANN 搜索参数集，并支持配置 ef（搜索范围）值。 | Go"
type: origin
token: shared-AnnParam-NewHNSWAnnParam
displayed_sidebar: goSidebar

---

# NewHNSWAnnParam()

此函数为 HNSW 索引创建一个 ANN 搜索参数集，并支持配置 ef（搜索范围）值。

```go
func NewHNSWAnnParam(ef int) hsnwAnnParam
```

**参数：**

- **ef**（*int*）

    搜索期间动态候选列表的大小。值越大，召回率越高，但延迟也会增加。该值必须大于或等于 topK。

**返回：**

*[AnnParam](./AnnParam-AnnParam)*

一个 ANN 搜索参数实例。通过 `WithAnnParam()` 将其传递给搜索选项。

**构建器方法：**

- `WithSeedEf(seedEf int)`

    设置用于为迭代器搜索提供初始值的 ef（knowhere FaissHnswConfig::seed_ef）。服务器默认值为 40。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create ANN search parameters
param := index.NewHNSWAnnParam(10)

// Use with a search option
option := milvusclient.NewSearchOption("collection_name", limit, vectors).
    WithAnnParam(param)
```
