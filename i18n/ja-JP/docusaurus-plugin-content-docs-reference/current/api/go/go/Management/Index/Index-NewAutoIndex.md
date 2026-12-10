---
title: "NewAutoIndex() | Go"
slug: /go/go/Index-NewAutoIndex
sidebar_label: "NewAutoIndex()"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "この関数は、データの特性に基づいて最適なインデックスアルゴリズムを自動的に選択する AUTOINDEX インデックス構成を作成します。 | Go"
type: docx
token: GDYxdLJ9HopKQoxJqknckyI1neb
sidebar_position: 2
keywords: 
  - ハイブリッドベクトル検索
  - 動画の重複排除
  - 動画の類似性検索
  - ベクトル検索
  - zilliz
  - zilliz cloud
  - クラウド
  - NewAutoIndex()
  - gov230
displayed_sidebar: goSidebar

---

# NewAutoIndex()

この関数は、データの特性に基づいて最適なインデックスアルゴリズムを自動的に選択する AUTOINDEX インデックス構成を作成します。

```go
func NewAutoIndex(metricType MetricType) Index
```

**パラメーター:**

- **[metricType](./Management-MetricType)** (*[MetricType](./Management-MetricType)*)

    類似性検索に使用する距離メトリックの種類です（例：entity.COSINE、entity.L2、entity.IP）。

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
idx := index.NewAutoIndex(entity.COSINE)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
