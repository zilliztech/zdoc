---
title: "NewHNSWPRQAnnParam() | Go"
slug: /go/go/AnnParam-NewHNSWPRQAnnParam
sidebar_label: "NewHNSWPRQAnnParam()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会为 HNSWPRQ 索引创建搜索参数配置，用于调整采用乘积残差量化的 HNSW 图在搜索时的行为。 | Go"
type: docx
token: Q0fhdp89yoorcSxu0nxct5unnWe
sidebar_position: 13
keywords: 
  - 语义搜索
  - 异常检测
  - sentence transformers
  - 推荐系统
  - Zilliz
  - Zilliz Cloud
  - 云
  - NewHNSWPRQAnnParam
  - gov230
displayed_sidebar: goSidebar

---

# NewHNSWPRQAnnParam()

此函数为 HNSW_PRQ 索引创建 ANN 搜索参数集，并支持配置 ef（搜索范围）值。

```go
func NewHNSWPRQAnnParam(ef int) *hnswQuantAnnParam
```

**参数：**

- **ef** (*int*)

    搜索期间动态候选列表的大小。值越大，召回率越高，但延迟也越大。必须大于或等于 topK。

**返回：**

*[AnnParam](./AnnParam-AnnParam)*

这是一个 ANN 搜索参数实例。请通过 `WithAnnParam()` 将其传递给搜索选项。

**构建器方法：**

- `WithRefineK(refineK float64)`

    设置细化索引重新排序的候选数量，该数量是所请求 top-k 的倍数。诸如 1.5 的小数值是有意义的。仅对使用 `WithRefineType` 构建的索引有用。

- `WithSeedEf(seedEf int)`

    设置用于初始化迭代器搜索的 ef。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create ANN search parameters
param := index.NewHNSWPRQAnnParam(10)

// Use with a search option
option := milvusclient.NewSearchOption("collection_name", limit, vectors).
    WithAnnParam(param)
```
