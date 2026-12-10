---
title: "NewDiskAnnParam() | Go"
slug: /go/go/AnnParam-NewDiskAnnParam
sidebar_label: "NewDiskAnnParam()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この関数は、設定可能な検索リストサイズを指定して、DiskANN インデックス用の ANN 検索パラメーターセットを作成します。 | Go"
type: origin
token: shared-AnnParam-NewDiskAnnParam
displayed_sidebar: goSidebar

---

# NewDiskAnnParam()

この関数は、設定可能な検索リストサイズを指定して、DiskANN インデックス用の ANN 検索パラメーターセットを作成します。

```go
func NewDiskAnnParam(searchList int) diskANNParam
```

**パラメーター:**

- **searchList** (*int*)

    DiskANN の検索リストのサイズです。値が大きいほど、レイテンシーと引き換えに再現率が向上します。

**戻り値:**

*[AnnParam](./AnnParam-AnnParam)*

ANN 検索パラメーターのインスタンスです。これを `WithAnnParam()` 経由で検索オプションに渡します。

**ビルダーメソッド:**

- `WithBeamwidth(beamwidth int)`

    検索イテレーションごとに発行される IO リクエストの最大数を設定します。

## 例\{#example}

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
