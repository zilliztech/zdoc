---
title: "NewSortedIndex() | Go"
slug: /go/go/Index-NewSortedIndex
sidebar_label: "NewSortedIndex()"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "この関数は、範囲ベースのスカラーフィールドクエリ用のソート済みインデックス構成を作成します。 | Go"
type: docx
token: JTQrddtCJoJBjwxrKZrcn1lPnEe
sidebar_position: 23
keywords: 
  - RAG LLM アーキテクチャ
  - プライベート LLM
  - NN 検索
  - LLM 評価
  - zilliz
  - zilliz cloud
  - クラウド
  - NewSortedIndex()
  - gov230
displayed_sidebar: goSidebar

---

# NewSortedIndex()

この関数は、範囲ベースのスカラーフィールドクエリ用のソート済みインデックス構成を作成します。

```go
func NewSortedIndex() Index
```

**戻り値:**

*[インデックス](./Index-Index)*

インデックス構成のインスタンスです。インデックスオプションを介して、これを `CreateIndex()` に渡します。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewSortedIndex()

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
