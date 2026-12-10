---
title: "NewMinHashLSHIndex() | Go"
slug: /go/go/Index-NewMinHashLSHIndex
sidebar_label: "NewMinHashLSHIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この関数は、局所性鋭敏型ハッシュを使用した集合類似性検索用の MinHash LSH インデックス構成を作成します。 | Go"
type: origin
token: shared-Index-NewMinHashLSHIndex
displayed_sidebar: goSidebar

---

# NewMinHashLSHIndex()

この関数は、局所性鋭敏型ハッシュを使用した集合類似性検索用の MinHash LSH インデックス構成を作成します。

```go
func NewMinHashLSHIndex(metricType entity.MetricType, lshBand int) *minhashLSHIndex
```

**パラメーター:**

- **[metricType](./Management-MetricType)** （*[entity.MetricType](./Management-MetricType)*）

    類似性検索で使用する距離メトリックの種類です（例：entity.COSINE、entity.L2、entity.IP）。

- **lshBand** （*int*）

    MinHash ベースの類似性検索に使用する LSH バンドの数です。

**戻り値:**

*[インデックス](./Index-Index)*

インデックス構成のインスタンスです。インデックスオプションを介して `CreateIndex()` に渡します。

**ビルダーメソッド:**

- `WithElementBitWidth(elementBitWidth int)`

    ハッシュ要素のビット幅を設定します。

- `WithLSHCodeInMem(lshCodeInMem int)`

    メモリに保持する LSH コードの数を設定します。

- `WithRawData(withRawData bool)`

    リファイン再ランキング用に生データを保存するかどうかを設定します。

- `WithBloomFilterFalsePositiveProb(fpProb float64)`

    ブルームフィルターの目標偽陽性確率を設定します。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewMinHashLSHIndex(entity.COSINE, 10)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
