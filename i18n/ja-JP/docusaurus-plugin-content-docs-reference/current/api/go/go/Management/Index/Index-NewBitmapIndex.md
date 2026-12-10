---
title: "NewBitmapIndex() | Go"
slug: /go/go/Index-NewBitmapIndex
sidebar_label: "NewBitmapIndex()"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "この関数は、カーディナリティの低いスカラーフィールドに対する効率的なフィルタリング用のビットマップインデックス構成を作成します。 | Go"
type: docx
token: EhzHdkYfUoOsprxhtPNcmMPKnEc
sidebar_position: 5
keywords: 
  - Pinecone ベクトルデータベース
  - 音声検索
  - セマンティック検索とは
  - 埋め込みモデル
  - zilliz
  - zilliz cloud
  - クラウド
  - NewBitmapIndex()
  - gov230
displayed_sidebar: goSidebar

---

# NewBitmapIndex()

この関数は、カーディナリティの低いスカラーフィールドに対する効率的なフィルタリング用のビットマップインデックス構成を作成します。

```go
func NewBitmapIndex() Index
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
idx := index.NewBitmapIndex()

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
