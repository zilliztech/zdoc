---
title: "NewSparseAnnParam() | Go"
slug: /go/go/AnnParam-NewSparseAnnParam
sidebar_label: "NewSparseAnnParam()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この関数は、スパースベクトルインデックス用の ANN 検索パラメーターセットを作成します。 | Go"
type: origin
token: shared-AnnParam-NewSparseAnnParam
displayed_sidebar: goSidebar

---

# NewSparseAnnParam()

この関数は、スパースベクトルインデックス用の ANN 検索パラメーターセットを作成します。

```go
func NewSparseAnnParam() sparseAnnParam
```

**戻り値:**

*[AnnParam](./AnnParam-AnnParam)*

ANN 検索パラメーターのインスタンスです。`WithAnnParam()` を介して、これを検索オプションに渡します。

**ビルダーメソッド:**

- `WithDropRatio(dropRatio float64)`

    検索中に破棄される低スコアエントリの割合を設定します。

- `WithSearchAlgo(algo string)`

    スパース検索アルゴリズムを設定します。

- `WithRefineFactor(refineFactor int)`

    要求された数より多くリファインする候補数を設定します。

- `WithDimMaxScoreRatio(ratio float64)`

    候補エントリのフィルタリングに使用する次元ごとの最大スコア比率を設定します。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create ANN search parameters
param := index.NewSparseAnnParam()

// Use with a search option
option := milvusclient.NewSearchOption("collection_name", limit, vectors).
    WithAnnParam(param)
```
