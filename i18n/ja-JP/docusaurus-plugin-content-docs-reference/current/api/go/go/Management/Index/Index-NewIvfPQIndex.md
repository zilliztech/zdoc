---
title: "NewIvfPQIndex() | Go"
slug: /go/go/Index-NewIvfPQIndex
sidebar_label: "NewIvfPQIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この関数は、クラスタリングとプロダクト量子化を組み合わせた、メモリ効率の高い検索向けの IVF_PQ インデックス構成を作成します。 | Go"
type: origin
token: shared-Index-NewIvfPQIndex
displayed_sidebar: goSidebar

---

# NewIvfPQIndex()

この関数は、クラスタリングとプロダクト量子化を組み合わせた、メモリ効率の高い検索向けの IVF_PQ インデックス構成を作成します。

```go
func NewIvfPQIndex(metricType MetricType, nlist int, m int, nbits int) Index
```

**パラメーター：**

- **[metricType](./Management-MetricType)** (*[MetricType](./Management-MetricType)*)

    類似検索に使用する距離メトリックの種類です（例：entity.COSINE、entity.L2、entity.IP）。

- **nlist** (*int*)

    クラスターユニット（転置リスト）の数です。値を大きくすると検索は高速になりますが、再現率は低下します。一般的な範囲は 1-65536 です。

- **m** (*int*)

    m です。

- **nbits** (*int*)

    プロダクト量子化のエンコードに使用するビット数です。通常は 8 です。

**戻り値：**

*[インデックス](./Index-Index)*

インデックス構成のインスタンスです。インデックスオプションを介して `CreateIndex()` に渡します。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewIvfPQIndex(entity.COSINE, 128, 4, 8)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
