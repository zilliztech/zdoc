---
title: "NewIvfAnnParam() | Go"
slug: /go/go/AnnParam-NewIvfAnnParam
sidebar_label: "NewIvfAnnParam()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此函数为 IVF 系列索引创建 ANN 搜索参数集，nprobe（要搜索的集群数）可配置。 | Go"
type: origin
token: shared-AnnParam-NewIvfAnnParam
displayed_sidebar: goSidebar

---

# NewIvfAnnParam()

此函数为 IVF 系列索引创建 ANN 搜索参数集，nprobe（要搜索的集群数）可配置。

```go
func NewIvfAnnParam(nprobe int) ivfAnnParam
```

**参数：**

- **nprobe** （*int*）

    要搜索的集群数。较高的值可提高召回率，但会增加延迟。

**返回：**

*[AnnParam](./AnnParam-AnnParam)*

ANN 搜索参数实例。可通过 `WithAnnParam()` 将其传递给搜索选项。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create ANN search parameters
param := index.NewIvfAnnParam(10)

// Use with a search option
option := milvusclient.NewSearchOption("collection_name", limit, vectors).
    WithAnnParam(param)
```
