---
title: "NewHNSWPQAnnParam() | Go"
slug: /go/go/AnnParam-NewHNSWPQAnnParam
sidebar_label: "NewHNSWPQAnnParam()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "この操作では、HNSW 量子化インデックスファミリー（HNSWSQ、HNSWPQ、HNSWPRQ）で共有される検索パラメーター構成を作成し、量子化 HNSW インデックスの検索時の動作を調整します。NewHNSWPRQAnnParam() と NewHNSWSQAnnParam() は、同じビルダーメソッドを持つ同じ型の構成を返します。 | Go"
type: docx
token: Fq1YdfEGFof2dixygELcgaomnrb
sidebar_position: 12
keywords: 
  - 機械学習
  - RAG
  - NLP
  - ニューラルネットワーク
  - zilliz
  - zilliz cloud
  - クラウド
  - NewHNSWPQAnnParam
  - gov230
displayed_sidebar: goSidebar

---

# NewHNSWPQAnnParam()

この関数は、設定可能な ef（検索スコープ）値を使用して、HNSW_PQ インデックス用の ANN 検索パラメーターセットを作成します。

```go
func NewHNSWPQAnnParam(ef int) *hnswQuantAnnParam
```

**パラメーター:**

- **ef** (*int*)

    検索中の動的候補リストのサイズです。値を大きくすると再現率が向上しますが、レイテンシーが増加します。topK 以上である必要があります。

**戻り値:**

*[AnnParam](./AnnParam-AnnParam)*

ANN 検索パラメーターのインスタンスです。検索オプションに渡すには、`WithAnnParam()` を使用します。

**ビルダーメソッド:**

- `WithRefineK(refineK float64)`

    リファインインデックスが再ランク付けする候補数を、要求された top-k の倍数として設定します。1.5 などの小数値も有効です。`WithRefineType` を使用して構築されたインデックスでのみ有効です。

- `WithSeedEf(seedEf int)`

    イテレーター検索を初期化するために使用する ef を設定します。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create ANN search parameters
param := index.NewHNSWPQAnnParam(10)

// Use with a search option
option := milvusclient.NewSearchOption("collection_name", limit, vectors).
    WithAnnParam(param)
```
