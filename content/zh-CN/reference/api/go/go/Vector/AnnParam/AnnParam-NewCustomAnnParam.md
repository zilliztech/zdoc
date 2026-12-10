---
title: "NewCustomAnnParam() | Go"
slug: /go/go/AnnParam-NewCustomAnnParam
sidebar_label: "NewCustomAnnParam()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此函数创建自定义 ANN 搜索参数集，允许您配置任意搜索参数。 | Go"
type: origin
token: shared-AnnParam-NewCustomAnnParam
displayed_sidebar: goSidebar

---

# NewCustomAnnParam()

此函数创建自定义 ANN 搜索参数集，允许您配置任意搜索参数。

```go
func NewCustomAnnParam() CustomAnnParam
```

**返回值：**

*[AnnParam](./AnnParam-AnnParam)*

一个 ANN 搜索参数实例。通过 `WithAnnParam()` 将其传递给搜索选项。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create ANN search parameters
param := index.NewCustomAnnParam()

// Use with a search option
option := milvusclient.NewSearchOption("collection_name", limit, vectors).
    WithAnnParam(param)
```
