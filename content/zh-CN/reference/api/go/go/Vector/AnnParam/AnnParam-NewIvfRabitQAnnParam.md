---
title: "NewIvfRabitQAnnParam() | Go"
slug: /go/go/AnnParam-NewIvfRabitQAnnParam
sidebar_label: "NewIvfRabitQAnnParam()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此函数使用可配置的 nprobe 值，为 IVF_RABITQ 索引创建一个 ANN 搜索参数集。 | Go"
type: origin
token: shared-AnnParam-NewIvfRabitQAnnParam
displayed_sidebar: goSidebar

---

# NewIvfRabitQAnnParam()

此函数使用可配置的 nprobe 值，为 IVF_RABITQ 索引创建一个 ANN 搜索参数集。

```go
func NewIvfRabitQAnnParam(nprobe int) *ivfRabitQAnnParam
```

**参数：**

- **nprobe** (*int*)

    要搜索的集群数量。值越大，召回率越高，但延迟也会增加。

**返回类型：**

*[AnnParam](./AnnParam-AnnParam)*

一个 ANN 搜索参数实例。通过 `WithAnnParam()` 将其传递给搜索选项。

**构建器方法：**

- `WithRabitQueryBits(rbqQueryBits int)`

    设置用于 RaBitQ 查询的位数。

- `WithRefineK(refineK int)`

    设置细化索引重新排序的候选数量。仅对使用 `WithRefineType` 构建的索引有用。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create ANN search parameters
param := index.NewIvfRabitQAnnParam(10)

// Use with a search option
option := milvusclient.NewSearchOption("collection_name", limit, vectors).
    WithAnnParam(param)
```
