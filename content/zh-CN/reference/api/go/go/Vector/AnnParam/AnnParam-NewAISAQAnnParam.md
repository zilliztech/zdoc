---
title: "NewAISAQAnnParam() | Go"
slug: /go/go/AnnParam-NewAISAQAnnParam
sidebar_label: "NewAISAQAnnParam()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会创建 AISAQ 搜索参数配置，用于调整 AISAQ 索引的搜索时行为。 | Go"
type: docx
token: D61ndr0TSocZRbxxLnRcfXr3nVg
sidebar_position: 11
keywords: 
  - Milvus 开源
  - Milvus 如何工作
  - Zilliz 向量 Database
  - Zilliz Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - NewAISAQAnnParam
  - gov230
displayed_sidebar: goSidebar

---

# NewAISAQAnnParam()

此函数会为 AISAQ 索引创建一组 ANN 搜索参数，支持可配置的搜索列表大小，以及可选的波束宽度和读取页缓存。

```go
func NewAISAQAnnParam(searchList int) *aisaqAnnParam
```

**参数：**

- **searchList** （*int*）

    AISAQ 的搜索列表大小。值越大，召回率越高，但延迟也会增加。

**返回：**

*[AnnParam](./AnnParam-AnnParam)*

一个 ANN 搜索参数实例。通过 `WithAnnParam()` 将其传递给搜索选项。

**构建器方法：**

- `WithBeamwidth(beamwidth int)`

    设置每次搜索迭代发出的最大 IO 请求数。

- `WithVectorsBeamwidth(beamwidth int)`

    设置用于压缩向量的波束宽度。

- `WithPQReadPageCacheSize(bytes int)`

    设置此搜索中每个线程的读取页缓存大小，单位为字节。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create ANN search parameters
param := index.NewAISAQAnnParam(10)

// Use with a search option
option := milvusclient.NewSearchOption("collection_name", limit, vectors).
    WithAnnParam(param)
```
