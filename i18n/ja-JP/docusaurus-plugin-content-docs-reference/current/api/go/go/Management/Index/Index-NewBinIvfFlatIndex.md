---
title: "NewBinIvfFlatIndex() | Go"
slug: /go/go/Index-NewBinIvfFlatIndex
sidebar_label: "NewBinIvfFlatIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この関数は、転置ファイルインデックスを使用したバイナリベクトル検索用の BIN_IVF_FLAT インデックス構成を作成します。 | Go"
type: origin
token: shared-Index-NewBinIvfFlatIndex
displayed_sidebar: goSidebar

---

# NewBinIvfFlatIndex()

この関数は、転置ファイルインデックスを使用したバイナリベクトル検索用の BIN_IVF_FLAT インデックス構成を作成します。

```go
func NewBinIvfFlatIndex(metricType MetricType, nlist int) Index
```

**パラメーター:**

- **[metricType](./Management-MetricType)** (*[MetricType](./Management-MetricType)*)

    類似性検索で使用する距離メトリクスの種類です（例：entity.COSINE、entity.L2、entity.IP）。

- **nlist** (*int*)

    クラスターユニット（転置リスト）の数です。値を大きくすると検索は高速になりますが、再現率は低下します。一般的な範囲は 1-65536 です。

**戻り値:**

*[Index](./Index-Index)*

インデックス構成のインスタンスです。インデックスオプションを介して `CreateIndex()` に渡します。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewBinIvfFlatIndex(entity.COSINE, 128)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
