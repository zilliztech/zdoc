---
title: "WithExtraIndexParams() | Go"
slug: /go/go/Index-WithExtraIndexParams
sidebar_label: "WithExtraIndexParams()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この関数は、追加の生のビルドパラメーターを既存のインデックス構成にマージします。型付きコンストラクターでは公開されていないエンジンパラメーターのためのエスケープハッチです。 | Go"
type: origin
token: shared-Index-WithExtraIndexParams
displayed_sidebar: goSidebar

---

# WithExtraIndexParams()

この関数は、追加の生のビルドパラメーターを既存のインデックス構成にマージします。型付きコンストラクターでは公開されていないエンジンパラメーターのためのエスケープハッチです。

```go
func WithExtraIndexParams(idx Index, extra map[string]string) Index
```

**パラメーター:**

- **idx** (*[インデックス](./Index-Index)*)

    拡張するインデックス構成です。

- **extra** (*map[string]string*)

    マージする追加のビルドパラメーターです。`index_type` と `metric_type` は予約済みであり、通知されずに無視されます。目的のインデックスに対応するコンストラクターを使用してください。その他のキーはすべて上書きされます。

**戻り値:**

*[インデックス](./Index-Index)*

ラップされたインデックス構成です。パラメーターはそのまま転送され、サーバーが名前と範囲を検証します。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration and extend it with an extra param
base := index.NewHNSWIndex(entity.COSINE, 16, 200)
idx := index.WithExtraIndexParams(base, map[string]string{"ef_search": "64"})

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
