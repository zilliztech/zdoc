---
title: "NewHNSWPRQAnnParam() | Go"
slug: /go/go/AnnParam-NewHNSWPRQAnnParam
sidebar_label: "NewHNSWPRQAnnParam()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "この操作では、HNSWPRQ インデックス用の検索パラメーター構成を作成し、積残差量子化された HNSW グラフの検索時の動作を調整します。 | Go"
type: docx
token: Q0fhdp89yoorcSxu0nxct5unnWe
sidebar_position: 13
keywords: 
  - セマンティック検索
  - 異常検知
  - Sentence Transformers
  - レコメンダーシステム
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - NewHNSWPRQAnnParam
  - gov230
displayed_sidebar: goSidebar

---

# NewHNSWPRQAnnParam()

この関数は、設定可能な ef（検索スコープ）値を使用して、HNSW_PRQ インデックス用の ANN 検索パラメーターセットを作成します。

```go
func NewHNSWPRQAnnParam(ef int) *hnswQuantAnnParam
```

**パラメーター:**

- **ef**（*int*）

    検索中の動的候補リストのサイズです。値を大きくすると再現率が向上しますが、レイテンシーが増加します。topK 以上である必要があります。

**戻り値:**

*[AnnParam](./AnnParam-AnnParam)*

ANN 検索パラメーターのインスタンスです。`WithAnnParam()` を介して検索オプションに渡します。

**ビルダーメソッド:**

- `WithRefineK(refineK float64)`

    リファインインデックスが再ランク付けする候補数を、要求された top-k の倍数として設定します。1.5 などの小数値も有効です。`WithRefineType` を指定して構築されたインデックスでのみ役立ちます。

- `WithSeedEf(seedEf int)`

    イテレーター検索をシードするために使用する ef を設定します。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create ANN search parameters
param := index.NewHNSWPRQAnnParam(10)

// Use with a search option
option := milvusclient.NewSearchOption("collection_name", limit, vectors).
    WithAnnParam(param)
```
