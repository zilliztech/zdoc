---
title: "NewJSONPathIndex() | Go"
slug: /go/go/Index-NewJSONPathIndex
sidebar_label: "NewJSONPathIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この関数は、JSON ドキュメント内にネストされたフィールド用の JSON パススカラーインデックスを作成します。 | Go"
type: origin
token: shared-Index-NewJSONPathIndex
displayed_sidebar: goSidebar

---

# NewJSONPathIndex()

この関数は、JSON ドキュメント内にネストされたフィールド用の JSON パススカラーインデックスを作成します。

```go
func NewJSONPathIndex(indexType IndexType, jsonCastType string, jsonPath string) *JSONPathIndex
```

**パラメーター：**

- **indexType** (*[IndexType](./Management-IndexType)*)

    JSON パスに適用するスカラーインデックスの種類です（例：`Inverted` または `Sorted`）。

- **jsonCastType** (*string*)

    JSON パスにある値を解釈するために使用する型です（例：`int64`、`float`、`varchar`）。

- **jsonPath** (*string*)

    JSON ドキュメント内の対象フィールドへのパスです。

**戻り値：**

*[インデックス](./Index-Index)*

インデックス設定のインスタンスです。これをインデックスオプション経由で `CreateIndex()` に渡します。

**ビルダーメソッド：**

- `WithIndexName(name string) *JSONPathIndex`

    インデックスの名前を設定します。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration for a JSON path
idx := index.NewJSONPathIndex(index.Inverted, "varchar", "metadata.category").WithIndexName("category_idx")

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "metadata", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
