---
title: "NewAISAQAnnParam() | Go"
slug: /go/go/AnnParam-NewAISAQAnnParam
sidebar_label: "NewAISAQAnnParam()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "この操作では、AISAQ インデックスの検索時の動作を調整する AISAQ 検索パラメーター構成を作成します。 | Go"
type: docx
token: D61ndr0TSocZRbxxLnRcfXr3nVg
sidebar_position: 11
keywords: 
  - Milvus オープンソース
  - Milvus の仕組み
  - Zilliz ベクトルデータベース
  - Zilliz データベース
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - NewAISAQAnnParam
  - gov230
displayed_sidebar: goSidebar

---

# NewAISAQAnnParam()

この関数は、設定可能な検索リストサイズと、オプションのビーム幅および読み取りページキャッシュを備えた、AISAQ インデックス用の ANN 検索パラメーターセットを作成します。

```go
func NewAISAQAnnParam(searchList int) *aisaqAnnParam
```

**パラメーター:**

- **searchList**（*int*）

    AISAQ の検索リストのサイズです。値が大きいほど、レイテンシーと引き換えに再現率が向上します。

**戻り値:**

*[AnnParam](./AnnParam-AnnParam)*

ANN 検索パラメーターのインスタンスです。これを `WithAnnParam()` 経由で検索オプションに渡します。

**ビルダーメソッド:**

- `WithBeamwidth(beamwidth int)`

    検索イテレーションごとに発行される IO リクエストの最大数を設定します。

- `WithVectorsBeamwidth(beamwidth int)`

    圧縮ベクトルに使用するビーム幅を設定します。

- `WithPQReadPageCacheSize(bytes int)`

    この検索におけるスレッドごとの読み取りページキャッシュサイズをバイト単位で設定します。

## 例\{#example}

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
