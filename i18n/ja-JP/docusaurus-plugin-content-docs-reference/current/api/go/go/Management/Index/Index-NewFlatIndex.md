---
title: "NewFlatIndex() | Go"
slug: /go/go/Index-NewFlatIndex
sidebar_label: "NewFlatIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この関数は、小規模なデータセットで厳密な最近傍検索を行うための FLAT（総当たり）インデックス設定を作成します。 | Go"
type: origin
token: shared-Index-NewFlatIndex
displayed_sidebar: goSidebar

---

# NewFlatIndex()

この関数は、小規模なデータセットで厳密な最近傍検索を行うための FLAT（総当たり）インデックス設定を作成します。

```go
func NewFlatIndex(metricType MetricType) Index
```

**パラメーター:**

- **[metricType](./Management-MetricType)** (*[MetricType](./Management-MetricType)*)

    類似性検索で使用する距離メトリクスの種類です（例：entity.COSINE、entity.L2、entity.IP）。

**戻り値:**

*[インデックス](./Index-Index)*

インデックス設定のインスタンスです。このインスタンスは、インデックスオプションを介して `CreateIndex()` に渡します。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewFlatIndex(entity.COSINE)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
