---
title: "NewHNSWIndex() | Go"
slug: /go/go/Index-NewHNSWIndex
sidebar_label: "NewHNSWIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この関数は、再現率の高いベクトル検索向けの HNSW（Hierarchical Navigable Small World）インデックス構成を作成します。 | Go"
type: origin
token: shared-Index-NewHNSWIndex
displayed_sidebar: goSidebar

---

# NewHNSWIndex()

この関数は、再現率の高いベクトル検索向けの HNSW（Hierarchical Navigable Small World）インデックス構成を作成します。

```go
func NewHNSWIndex(metricType MetricType, m int, efConstruction int) Index
```

**パラメーター：**

- **[metricType](./Management-MetricType)** (*[MetricType](./Management-MetricType)*)

    類似性検索に使用する距離メトリックの種類です（例：entity.COSINE、entity.L2、entity.IP）。

- **m** (*int*)

    各要素の双方向リンク数です。値を大きくすると再現率は向上しますが、メモリ使用量が増加します。一般的な範囲は 4-64 です。

- **efConstruction** (*int*)

    インデックス構築中の動的候補リストのサイズです。値を大きくするとインデックス品質は向上しますが、構築時間が長くなります。一般的な範囲は 8-512 です。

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
idx := index.NewHNSWIndex(entity.COSINE, 16, 200)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
