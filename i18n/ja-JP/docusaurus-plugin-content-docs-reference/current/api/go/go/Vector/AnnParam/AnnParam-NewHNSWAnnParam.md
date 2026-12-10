---
title: "NewHNSWAnnParam() | Go"
slug: /go/go/AnnParam-NewHNSWAnnParam
sidebar_label: "NewHNSWAnnParam()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この関数は、設定可能な ef（検索スコープ）値を備えた、HNSW インデックス用の ANN 検索パラメーターセットを作成します。 | Go"
type: origin
token: shared-AnnParam-NewHNSWAnnParam
displayed_sidebar: goSidebar

---

# NewHNSWAnnParam()

この関数は、設定可能な ef（検索スコープ）値を備えた、HNSW インデックス用の ANN 検索パラメーターセットを作成します。

```go
func NewHNSWAnnParam(ef int) hsnwAnnParam
```

**パラメーター：**

- **ef** (*int*)

    検索時の動的候補リストのサイズです。値が大きいほど再現率が向上しますが、レイテンシーも増加します。topK 以上にする必要があります。

**戻り値：**

*[AnnParam](./AnnParam-AnnParam)*

ANN 検索パラメーターのインスタンスです。これを `WithAnnParam()` 経由で検索オプションに渡します。

**ビルダーメソッド：**

- `WithSeedEf(seedEf int)`

    イテレーター検索をシードするために使用する ef を設定します（knowhere FaissHnswConfig::seed_ef）。サーバーのデフォルト値は 40 です。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create ANN search parameters
param := index.NewHNSWAnnParam(10)

// Use with a search option
option := milvusclient.NewSearchOption("collection_name", limit, vectors).
    WithAnnParam(param)
```
