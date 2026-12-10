---
title: "NewRTreeIndexBuilder() | Go"
slug: /go/go/Index-NewRTreeIndexBuilder
sidebar_label: "NewRTreeIndexBuilder()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この関数は、ジオメトリフィールドに対する空間データクエリ用の RTree インデックス構成を構築するためのビルダーを作成します。 | Go"
type: origin
token: shared-Index-NewRTreeIndexBuilder
displayed_sidebar: goSidebar

---

# NewRTreeIndexBuilder()

この関数は、ジオメトリフィールドに対する空間データクエリ用の RTree インデックス構成を構築するためのビルダーを作成します。

```go
func NewRTreeIndexBuilder() *RTreeIndexBuilder
```

**戻り値：**

*[インデックス](./Index-Index)*

インデックス構成のインスタンスです。返されたビルダーで `Build()` を呼び出してから、その結果をインデックスオプション経由で `CreateIndex()` に渡します。

**ビルダーメソッド：**

- `Build() Index`

    構築された RTree インデックスを返します。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewRTreeIndexBuilder().Build()

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "geometry_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
