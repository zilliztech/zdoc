---
title: "NewInvertedIndex() | Go"
slug: /go/go/Index-NewInvertedIndex
sidebar_label: "NewInvertedIndex()"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "この関数は、効率的なスカラーフィールドのフィルタリング用の転置インデックス構成を作成します。 | Go"
type: docx
token: TxKwd5bEqoHUuLxqENic3Uv6nhg
sidebar_position: 14
keywords: 
  - knn
  - 画像検索
  - LLMs
  - Machine Learning
  - zilliz
  - zilliz cloud
  - クラウド
  - NewInvertedIndex()
  - gov230
displayed_sidebar: goSidebar

---

# NewInvertedIndex()

この関数は、効率的なスカラーフィールドのフィルタリング用の転置インデックス構成を作成します。

```go
func NewInvertedIndex() Index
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
idx := index.NewInvertedIndex()

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
