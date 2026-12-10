---
title: "NewSCANNAnnParam() | Go"
slug: /go/go/AnnParam-NewSCANNAnnParam
sidebar_label: "NewSCANNAnnParam()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この関数は、nprobe と reorder_k の値を設定できる、SCANN インデックス用の ANN 検索パラメーターセットを作成します。 | Go"
type: origin
token: shared-AnnParam-NewSCANNAnnParam
displayed_sidebar: goSidebar

---

# NewSCANNAnnParam()

この関数は、nprobe と reorder_k の値を設定できる、SCANN インデックス用の ANN 検索パラメーターセットを作成します。

```go
func NewSCANNAnnParam(nprobe int, reorderK int) scannAnnParam
```

**パラメーター:**

- **nprobe** (*int*)

    検索するクラスターの数です。値を大きくすると再現率は向上しますが、レイテンシーが増加します。

- **reorderK** (*int*)

    元のベクトルを使用して並べ替える候補の数です。topK 以上である必要があります。

**戻り値:**

*[AnnParam](./AnnParam-AnnParam)*

ANN 検索パラメーターのインスタンスです。これを `WithAnnParam()` を介して検索オプションに渡します。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create ANN search parameters
param := index.NewSCANNAnnParam(10, 10)

// Use with a search option
option := milvusclient.NewSearchOption("collection_name", limit, vectors).
    WithAnnParam(param)
```
