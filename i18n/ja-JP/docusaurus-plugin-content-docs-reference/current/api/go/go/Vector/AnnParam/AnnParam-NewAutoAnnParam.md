---
title: "NewAutoAnnParam() | Go"
slug: /go/go/AnnParam-NewAutoAnnParam
sidebar_label: "NewAutoAnnParam()"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "この関数は、設定可能な検索精度レベルを指定して、AUTOINDEX 用の ANN 検索パラメーターセットを作成します。 | Go"
type: docx
token: VFR6dvKoyo0Pl5x6a44cbIJ8n3f
sidebar_position: 2
keywords: 
  - マルチモーダル RAG
  - LLM ハルシネーション
  - ハイブリッド検索
  - 字句検索
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - NewAutoAnnParam()
  - gov230
displayed_sidebar: goSidebar

---

# NewAutoAnnParam()

この関数は、設定可能な検索精度レベルを指定して、AUTOINDEX 用の ANN 検索パラメーターセットを作成します。

```go
func NewAutoAnnParam(level int) autoAnnParam
```

**パラメーター:**

- **level** (*int*)

    検索精度レベル（1～5）です。値が大きいほど再現率は高くなりますが、レイテンシーが増加します。

**戻り値:**

*[AnnParam](./AnnParam-AnnParam)*

ANN 検索パラメーターのインスタンスです。検索オプションに渡すには、`WithAnnParam()` を使用します。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create ANN search parameters
param := index.NewAutoAnnParam(10)

// Use with a search option
option := milvusclient.NewSearchOption("collection_name", limit, vectors).
    WithAnnParam(param)
```
