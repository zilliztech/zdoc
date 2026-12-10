---
title: "NewSCANNIndex() | Go"
slug: /go/go/Index-NewSCANNIndex
sidebar_label: "NewSCANNIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この関数は、高速な近似検索用の SCANN（Scalable Nearest Neighbors）インデックス構成を作成します。 | Go"
type: origin
token: shared-Index-NewSCANNIndex
displayed_sidebar: goSidebar

---

# NewSCANNIndex()

この関数は、高速な近似検索用の SCANN（Scalable Nearest Neighbors）インデックス構成を作成します。

```go
func NewSCANNIndex(metricType MetricType, nlist int, withRawData bool) Index
```

**パラメーター：**

- **[metricType](./Management-MetricType)** (*[MetricType](./Management-MetricType)*)

    類似検索に使用する距離メトリックの種類です（例：entity.COSINE、entity.L2、entity.IP）。

- **nlist** (*int*)

    クラスターユニット（転置リスト）の数です。値を大きくすると検索速度は向上しますが、再現率は低下します。一般的な範囲は 1-65536 です。

- **withRawData** (*bool*)

    再ランキングのためにインデックスとともに生のベクトルを保存するかどうかです。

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
idx := index.NewSCANNIndex(entity.COSINE, 128, true)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
