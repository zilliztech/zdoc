---
title: "NewHNSWPQIndex() | Go"
slug: /go/go/Index-NewHNSWPQIndex
sidebar_label: "NewHNSWPQIndex()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "この操作では、プロダクト量子化（HNSWPQ）を使用した HNSW インデックス構成を作成し、HNSW グラフ上でプロダクト量子化によりベクトルを圧縮します。 | Go"
type: docx
token: CSCNdLVEGoURMaxD9iXcw11onhE
sidebar_position: 29
keywords: 
  - Chroma ベクトルデータベース
  - NLP 検索
  - LLM ハルシネーション
  - マルチモーダル検索
  - zilliz
  - zilliz cloud
  - クラウド
  - NewHNSWPQIndex
  - gov230
displayed_sidebar: goSidebar

---

# NewHNSWPQIndex()

この関数は、メモリ使用量を削減するためにベクトルをプロダクト量子化した HNSW_PQ インデックス構成を作成します。

```go
func NewHNSWPQIndex(metricType MetricType, m int, efConstruction int, pqM int, nbits int) *hnswPQIndex
```

**パラメーター:**

- **[metricType](./Management-MetricType)** (*[MetricType](./Management-MetricType)*)

    類似検索で使用する距離メトリックの種類です（例：entity.COSINE、entity.L2、entity.IP）。

- **m** (*int*)

    各要素の双方向リンク数です。値を大きくすると再現率は向上しますが、メモリ使用量が増加します。一般的な範囲は 4-64 です。

- **efConstruction** (*int*)

    インデックス構築時の動的候補リストのサイズです。値を大きくするとインデックスの品質は向上しますが、構築時間が長くなります。一般的な範囲は 8-512 です。

- **pqM** (*int*)

    PQ サブ量子化器の数です（サーバーのデフォルト値は 32）。

- **nbits** (*int*)

    サブ量子化器あたりのビット数です。範囲は [1, 24] です（サーバーのデフォルト値は 8）。

**戻り値:**

*[インデックス](./Index-Index)*

インデックス構成のインスタンスです。このインスタンスをインデックスオプションを介して `CreateIndex()` に渡します。

**ビルダーメソッド:**

- `WithRefineType(refineType string) *hnswPQIndex`

    リファインインデックスを有効にし、その精度を設定します。Knowhere は sq4u / sq6 / sq8 / fp16 / bf16 / fp32 / flat を受け入れます。リファインインデックスは、量子化されたベクトルとともに全精度のベクトルを保持し、それらを使用して再ランク付けします。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewHNSWPQIndex(entity.COSINE, 16, 200, 32, 8)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
