---
title: "NewIvfRabitQAnnParam() | Go"
slug: /go/go/AnnParam-NewIvfRabitQAnnParam
sidebar_label: "NewIvfRabitQAnnParam()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この関数は、設定可能な nprobe 値を備えた、IVF_RABITQ インデックス用の ANN 検索パラメーターセットを作成します。 | Go"
type: origin
token: shared-AnnParam-NewIvfRabitQAnnParam
displayed_sidebar: goSidebar

---

# NewIvfRabitQAnnParam()

この関数は、設定可能な nprobe 値を備えた、IVF_RABITQ インデックス用の ANN 検索パラメーターセットを作成します。

```go
func NewIvfRabitQAnnParam(nprobe int) *ivfRabitQAnnParam
```

**パラメーター：**

- **nprobe** (*int*)

    検索対象のクラスター数です。値を大きくすると再現率は向上しますが、レイテンシーが増加します。

**戻り値：**

*[AnnParam](./AnnParam-AnnParam)*

ANN 検索パラメーターのインスタンスです。これを `WithAnnParam()` 経由で検索オプションに渡します。

**ビルダーメソッド：**

- `WithRabitQueryBits(rbqQueryBits int)`

    RaBitQ クエリに使用するビット数を設定します。

- `WithRefineK(refineK int)`

    リファインインデックスが再ランク付けする候補数を設定します。`WithRefineType` で構築したインデックスでのみ有効です。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create ANN search parameters
param := index.NewIvfRabitQAnnParam(10)

// Use with a search option
option := milvusclient.NewSearchOption("collection_name", limit, vectors).
    WithAnnParam(param)
```
