---
title: "NewRTreeIndexWithParams() | Go"
slug: /go/go/Index-NewRTreeIndexWithParams
sidebar_label: "NewRTreeIndexWithParams()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この関数は、ジオメトリフィールドに対する空間データクエリ用の R-tree インデックス構成を作成します。 | Go"
type: origin
token: shared-Index-NewRTreeIndexWithParams
displayed_sidebar: goSidebar

---

# NewRTreeIndexWithParams()

この関数は、ジオメトリフィールドに対する空間データクエリ用の R-tree インデックス構成を作成します。

```go
func NewRTreeIndexWithParams() Index
```

**戻り値:**

*[インデックス](./Index-Index)*

インデックス構成のインスタンスです。これは、インデックスオプションを介して `CreateIndex()` に渡します。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewRTreeIndexWithParams()

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "geometry_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
