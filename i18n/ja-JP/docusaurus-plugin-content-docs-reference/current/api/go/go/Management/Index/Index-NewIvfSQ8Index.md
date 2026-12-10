---
title: "NewIvfSQ8Index() | Go"
slug: /go/go/Index-NewIvfSQ8Index
sidebar_label: "NewIvfSQ8Index()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この関数は、8 ビットのスカラー量子化を使用してメモリ使用量を削減する IVF_SQ8 インデックス設定を作成します。 | Go"
type: origin
token: shared-Index-NewIvfSQ8Index
displayed_sidebar: goSidebar

---

# NewIvfSQ8Index()

この関数は、8 ビットのスカラー量子化を使用してメモリ使用量を削減する IVF_SQ8 インデックス設定を作成します。

```go
func NewIvfSQ8Index(metricType MetricType, nlist int) Index
```

**パラメーター:**

- **[metricType](./Management-MetricType)** (*[MetricType](./Management-MetricType)*)

    類似検索に使用する距離メトリクスの種類です（例：entity.COSINE、entity.L2、entity.IP）。

- **nlist** (*int*)

    クラスターユニット（転置リスト）の数です。値を大きくすると検索は高速になりますが、再現率は低下します。一般的な範囲は 1〜65536 です。

**戻り値:**

*[インデックス](./Index-Index)*

インデックス設定のインスタンスです。インデックスオプションを介して、これを `CreateIndex()` に渡します。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewIvfSQ8Index(entity.COSINE, 128)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
