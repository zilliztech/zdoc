---
title: "NewGPUCagraIndex() | Go"
slug: /go/go/Index-NewGPUCagraIndex
sidebar_label: "NewGPUCagraIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この関数は、高性能なグラフベースの GPU 検索用の GPU CAGRA インデックス構成を作成します。 | Go"
type: origin
token: shared-Index-NewGPUCagraIndex
displayed_sidebar: goSidebar

---

# NewGPUCagraIndex()

この関数は、高性能なグラフベースの GPU 検索用の GPU CAGRA インデックス構成を作成します。

```go
func NewGPUCagraIndex(metricType MetricType, intermediateGraphDegree, graphDegree int, ) Index
```

**パラメーター：**

- **[metricType](./Management-MetricType)** (*[MetricType](./Management-MetricType)*)

    類似性検索に使用する距離メトリックの種類です（例：entity.COSINE、entity.L2、entity.IP）。

- **intermediateGraphDegree** (*int*)

    CAGRA 構築時の中間グラフの次数です。

- **graphDegree** (*int*)

    最終グラフの次数です。値が小さいほどメモリ使用量が少なくなり、値が大きいほど再現率が向上します。

**戻り値：**

*[インデックス](./Index-Index)*

インデックス構成のインスタンスです。インデックスオプションを介して、これを `CreateIndex()` に渡します。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewGPUCagraIndex(entity.COSINE, 128, 64)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
