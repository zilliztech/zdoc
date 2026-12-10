---
title: "NewHNSWPRQIndex() | Go"
slug: /go/go/Index-NewHNSWPRQIndex
sidebar_label: "NewHNSWPRQIndex()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "この操作では、積残差量子化（HNSWPRQ）を使用した HNSW インデックス設定を作成し、残差量子化ステージで圧縮距離を改善します。 | Go"
type: docx
token: NBFFdeNtcoQFP4xUj3vccXWGnJe
sidebar_position: 30
keywords: 
  - Zilliz ベクトルデータベース
  - Zilliz データベース
  - 非構造化データ
  - ベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - NewHNSWPRQIndex
  - gov230
displayed_sidebar: goSidebar

---

# NewHNSWPRQIndex()

この関数は、メモリ使用量を削減するために、ベクトルを積残差量子化器で量子化する HNSW_PRQ インデックス設定を作成します。

```go
func NewHNSWPRQIndex(metricType MetricType, m int, efConstruction int, pqM int, nrq int, nbits int) *hnswPRQIndex
```

**パラメーター:**

- **[metricType](./Management-MetricType)** (*[MetricType](./Management-MetricType)*)

    類似検索に使用する距離メトリックの種類です（例：entity.COSINE、entity.L2、entity.IP）。

- **m** (*int*)

    各要素の双方向リンク数です。値を大きくすると再現率は向上しますが、メモリ使用量が増加します。一般的な範囲は 4-64 です。

- **efConstruction** (*int*)

    インデックス構築中の動的候補リストのサイズです。値を大きくするとインデックス品質は向上しますが、構築時間が長くなります。一般的な範囲は 8-512 です。

- **pqM** (*int*)

    分割数です（サーバーのデフォルト値は 2）。

- **nrq** (*int*)

    残差量子化器の数です。範囲は [1, 16] です（サーバーのデフォルト値は 2）。

- **nbits** (*int*)

    サブ量子化器あたりのビット数です。範囲は [1, 24] です（サーバーのデフォルト値は 8）。

**戻り値:**

*[インデックス](./Index-Index)*

インデックス設定のインスタンスです。これをインデックスオプション経由で `CreateIndex()` に渡します。

**ビルダーメソッド:**

- `WithRefineType(refineType string) *hnswPRQIndex`

    リファインインデックスを有効にし、その精度を設定します。Knowhere では sq4u / sq6 / sq8 / fp16 / bf16 / fp32 / flat を受け入れます。リファインインデックスは、量子化されたベクトルと並行して全精度のベクトルを保持し、それらを使用して再ランク付けします。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewHNSWPRQIndex(entity.COSINE, 16, 200, 2, 2, 8)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
