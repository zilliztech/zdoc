---
title: "NewIvfFlatIndex() | Go"
slug: /go/go/Index-NewIvfFlatIndex
sidebar_label: "NewIvfFlatIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この関数は、精度と速度のバランスを取るためにベクトルをクラスターに分割する IVF_FLAT インデックス構成を作成します。 | Go"
type: origin
token: shared-Index-NewIvfFlatIndex
displayed_sidebar: goSidebar

---

# NewIvfFlatIndex()

この関数は、精度と速度のバランスを取るためにベクトルをクラスターに分割する IVF_FLAT インデックス構成を作成します。

```go
func NewIvfFlatIndex(metricType MetricType, nlist int) Index
```

**パラメーター：**

- **[metricType](./Management-MetricType)** (*[MetricType](./Management-MetricType)*)

    類似度検索に使用する距離メトリックの種類です（例：entity.COSINE、entity.L2、entity.IP）。

- **nlist** (*int*)

    クラスターユニット（転置リスト）の数です。値を大きくすると検索速度は向上しますが、再現率は低下します。一般的な範囲は 1-65536 です。

**戻り値：**

*[インデックス](./Index-Index)*

インデックス構成インスタンスです。インデックスオプションを介して `CreateIndex()` に渡します。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewIvfFlatIndex(entity.COSINE, 128)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
