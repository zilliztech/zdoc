---
title: "NewIvfRabitQIndex() | Go"
slug: /go/go/Index-NewIvfRabitQIndex
sidebar_label: "NewIvfRabitQIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この関数は、RaBitQ 量子化を使用して効率的なベクトル圧縮を行う IVF_RABITQ インデックス構成を作成します。 | Go"
type: origin
token: shared-Index-NewIvfRabitQIndex
displayed_sidebar: goSidebar

---

# NewIvfRabitQIndex()

この関数は、RaBitQ 量子化を使用して効率的なベクトル圧縮を行う IVF_RABITQ インデックス構成を作成します。

```go
func NewIvfRabitQIndex(metricType MetricType, nlist int) *ivfRabitQIndex
```

**パラメーター：**

- **[metricType](./Management-MetricType)** (*[MetricType](./Management-MetricType)*)

    類似検索に使用する距離メトリクスの種類です（例：entity.COSINE、entity.L2、entity.IP）。

- **nlist** (*int*)

    クラスターユニット（転置リスト）の数です。値を大きくすると検索速度は向上しますが、再現率は低下します。一般的な範囲は 1-65536 です。

**戻り値：**

*[インデックス](./Index-Index)*

インデックス構成のインスタンスです。これをインデックスオプションを介して `CreateIndex()` に渡します。

**ビルダーメソッド：**

- `WithRbqBits(rbqBits int)`

    RaBitQ 量子化に使用するビット数を設定します。

- `WithRefineType(refineType string)`

    リファインインデックスを有効にし、その精度を設定します。Knowhere は sq4u / sq6 / sq8 / fp16 / bf16 / fp32 / flat を受け入れます。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewIvfRabitQIndex(entity.COSINE, 128)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
