---
title: "NewCustomAnnParam() | Go"
slug: /go/go/AnnParam-NewCustomAnnParam
sidebar_label: "NewCustomAnnParam()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この関数は、任意の検索パラメーターを設定できるカスタム ANN 検索パラメーターセットを作成します。 | Go"
type: origin
token: shared-AnnParam-NewCustomAnnParam
displayed_sidebar: goSidebar

---

# NewCustomAnnParam()

この関数は、任意の検索パラメーターを設定できるカスタム ANN 検索パラメーターセットを作成します。

```go
func NewCustomAnnParam() CustomAnnParam
```

**戻り値：**

*[AnnParam](./AnnParam-AnnParam)*

ANN 検索パラメーターのインスタンスです。`WithAnnParam()` を介して検索オプションに渡します。

## 例\{#example}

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
