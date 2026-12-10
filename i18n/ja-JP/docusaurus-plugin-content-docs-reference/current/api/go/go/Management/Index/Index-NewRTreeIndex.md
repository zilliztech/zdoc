---
title: "NewRTreeIndex() | Go"
slug: /go/go/Index-NewRTreeIndex
sidebar_label: "NewRTreeIndex()"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "この関数は、ジオメトリフィールドに対する空間データクエリ用の R-tree インデックス構成を作成します。 | Go"
type: docx
token: I053djRjsob1JJxKXvUcGelbn2d
sidebar_position: 21
keywords: 
  - HNSW
  - 非構造化データとは
  - ベクトル埋め込み
  - ベクトルストア
  - zilliz
  - zilliz cloud
  - クラウド
  - NewRTreeIndex()
  - gov230
displayed_sidebar: goSidebar

---

# NewRTreeIndex()

この関数は、ジオメトリフィールドに対する空間データクエリ用の R-tree インデックス構成を作成します。

```go
func NewRTreeIndex() Index
```

**戻り値:**

*[インデックス](./Index-Index)*

インデックス構成のインスタンスです。これは、インデックスオプションを介して `CreateIndex()` に渡します。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewRTreeIndex()

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
