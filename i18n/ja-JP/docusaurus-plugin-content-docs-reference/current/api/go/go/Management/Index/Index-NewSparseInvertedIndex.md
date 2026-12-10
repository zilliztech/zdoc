---
title: "NewSparseInvertedIndex() | Go"
slug: /go/go/Index-NewSparseInvertedIndex
sidebar_label: "NewSparseInvertedIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この関数は、転置インデックス構造を使用したスパースベクトル検索用の SPARSE_INVERTED_INDEX 構成を作成します。 | Go"
type: origin
token: shared-Index-NewSparseInvertedIndex
displayed_sidebar: goSidebar

---

# NewSparseInvertedIndex()

この関数は、転置インデックス構造を使用したスパースベクトル検索用の SPARSE_INVERTED_INDEX 構成を作成します。

```go
func NewSparseInvertedIndex(metricType MetricType, dropRatio float64) Index
```

**パラメーター：**

- **[metricType](./Management-MetricType)** (*[MetricType](./Management-MetricType)*)

    類似性検索に使用する距離メトリックの種類です（例：entity.COSINE、entity.L2、entity.IP）。

- **dropRatio** (*float64*)

    インデックス作成中に破棄する小さいベクトル値の割合です。範囲：[0, 1)。

**戻り値：**

*[インデックス](./Index-Index)*

インデックス構成のインスタンスです。このインスタンスを、インデックスオプションを介して `CreateIndex()` に渡します。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewSparseInvertedIndex(entity.COSINE, 0.2)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
