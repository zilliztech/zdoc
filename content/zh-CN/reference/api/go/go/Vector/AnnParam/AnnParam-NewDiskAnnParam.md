---
title: "NewDiskAnnParam() | Go"
slug: /go/go/AnnParam-NewDiskAnnParam
sidebar_label: "NewDiskAnnParam()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此函数为 DiskANN 索引创建一组 ANN 搜索参数，并可配置搜索列表大小。 | Go"
type: origin
token: shared-AnnParam-NewDiskAnnParam
displayed_sidebar: goSidebar

---

# NewDiskAnnParam()

此函数为 DiskANN 索引创建一组 ANN 搜索参数，并可配置搜索列表大小。

```go
func NewDiskAnnParam(searchList int) diskANNParam
```

**参数：**

- **searchList**（*int*）

    DiskANN 的搜索列表大小。值越高，召回率越高，但会以延迟增加为代价。

**返回：**

*[AnnParam](./AnnParam-AnnParam)*

一个 ANN 搜索参数实例。通过 `WithAnnParam()` 将其传递给搜索选项。

**构建器方法：**

- `WithBeamwidth(beamwidth int)`

    设置每次搜索迭代发出的最大 IO 请求数。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create ANN search parameters
param := index.NewDiskAnnParam(10)

// Use with a search option
option := milvusclient.NewSearchOption("collection_name", limit, vectors).
    WithAnnParam(param)
```
