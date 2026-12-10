---
title: "NewHNSWSQIndex() | Go"
slug: /go/go/Index-NewHNSWSQIndex
sidebar_label: "NewHNSWSQIndex()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "この操作は、スカラー量子化（HNSWSQ）を備えた HNSW インデックス構成を作成し、HNSW グラフ上でスカラー量子化を使用してベクトルを圧縮します。 | Go"
type: docx
token: DF4UdECmLoD4mkxNi8scrntlnmf
sidebar_position: 31
keywords: 
  - ベクトルストア
  - オープンソースベクトルデータベース
  - ベクトルインデックス
  - オープンソースのベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - NewHNSWSQIndex
  - gov230
displayed_sidebar: goSidebar

---

# NewHNSWSQIndex()

この関数は、メモリ使用量を削減するためにベクトルをスカラー量子化した HNSW_SQ インデックス構成を作成します。`sqType` で量子化器を選択します。

```go
func NewHNSWSQIndex(metricType MetricType, m int, efConstruction int, sqType string) *hnswSQIndex
```

**パラメーター:**

- **[metricType](./Management-MetricType)** (*[MetricType](./Management-MetricType)*)

    類似検索に使用する距離メトリックのタイプです（例: entity.COSINE、entity.L2、entity.IP）。

- **m** (*int*)

    各要素の双方向リンク数です。値を大きくすると再現率は向上しますが、メモリ使用量が増加します。一般的な範囲: 4-64。

- **efConstruction** (*int*)

    インデックス構築時の動的候補リストのサイズです。値を大きくするとインデックス品質は向上しますが、ビルド時間が長くなります。一般的な範囲: 8-512。

- **sqType** (*string*)

    スカラー量子化器です。Knowhere は sq4u / sq6 / sq8 / fp16 / bf16 を受け付けます。デフォルトは SQ8 です。

**戻り値:**

*[インデックス](./Index-Index)*

インデックス構成のインスタンスです。インデックスオプションを介して `CreateIndex()` に渡します。

**ビルダーメソッド:**

- `WithRefineType(refineType string) *hnswSQIndex`

    リファインインデックスを有効にし、その精度を設定します。Knowhere は sq4u / sq6 / sq8 / fp16 / bf16 / fp32 / flat を受け付けます。リファインインデックスは、量子化されたベクトルとともに全精度のベクトルを保持し、それらを使用して再ランク付けします。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewHNSWSQIndex(entity.COSINE, 16, 200, "sq8")

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
