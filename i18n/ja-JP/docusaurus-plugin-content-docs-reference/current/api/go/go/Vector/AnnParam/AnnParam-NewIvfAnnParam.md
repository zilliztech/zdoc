---
title: "NewIvfAnnParam() | Go"
slug: /go/go/AnnParam-NewIvfAnnParam
sidebar_label: "NewIvfAnnParam()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この関数は、設定可能な nprobe（検索するクラスター数）を指定して、IVF ファミリーのインデックス向けの ANN 検索パラメーターセットを作成します。 | Go"
type: origin
token: shared-AnnParam-NewIvfAnnParam
displayed_sidebar: goSidebar

---

# NewIvfAnnParam()

この関数は、設定可能な nprobe（検索するクラスター数）を指定して、IVF ファミリーのインデックス向けの ANN 検索パラメーターセットを作成します。

```go
func NewIvfAnnParam(nprobe int) ivfAnnParam
```

**パラメーター：**

- **nprobe** (*int*)

    検索するクラスター数です。値を大きくすると再現率は向上しますが、レイテンシーが増加します。

**戻り値：**

*[AnnParam](./AnnParam-AnnParam)*

ANN 検索パラメーターのインスタンスです。このインスタンスを検索オプションに渡すには、`WithAnnParam()` を使用します。

## 例\{#example}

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
