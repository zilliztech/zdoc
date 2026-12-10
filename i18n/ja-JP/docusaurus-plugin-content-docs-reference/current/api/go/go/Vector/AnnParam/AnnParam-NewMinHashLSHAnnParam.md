---
title: "NewMinHashLSHAnnParam() | Go"
slug: /go/go/AnnParam-NewMinHashLSHAnnParam
sidebar_label: "NewMinHashLSHAnnParam()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この関数は、MinHash LSH インデックスの ANN 検索パラメーターセットを作成します。 | Go"
type: origin
token: shared-AnnParam-NewMinHashLSHAnnParam
displayed_sidebar: goSidebar

---

# NewMinHashLSHAnnParam()

この関数は、MinHash LSH インデックスの ANN 検索パラメーターセットを作成します。

```go
func NewMinHashLSHAnnParam() *minHashLSHAnnParam
```

**戻り値：**

*[AnnParam](./AnnParam-AnnParam)*

ANN 検索パラメーターのインスタンスです。`WithAnnParam()` を介して検索オプションに渡します。

**ビルダーメソッド：**

- `WithSearchWithJACCARD(searchWithJACCARD bool)`

    検索で Jaccard 類似度を使用するかどうかを設定します。

- `WithRefineK(refineK int)`

    リファインインデックスが再ランク付けする候補の数を設定します。`WithRawData` で構築されたインデックスでのみ役立ちます。

- `WithBatchSearch(batchSearch bool)`

    バッチ検索を使用するかどうかを設定します。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create ANN search parameters
param := index.NewMinHashLSHAnnParam()

// Use with a search option
option := milvusclient.NewSearchOption("collection_name", limit, vectors).
    WithAnnParam(param)
```
