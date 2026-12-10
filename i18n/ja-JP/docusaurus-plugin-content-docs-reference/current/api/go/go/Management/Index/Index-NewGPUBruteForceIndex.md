---
title: "NewGPUBruteForceIndex() | Go"
slug: /go/go/Index-NewGPUBruteForceIndex
sidebar_label: "NewGPUBruteForceIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この関数は、GPU ハードウェアで高速化された完全検索用の GPU ブルートフォースインデックス構成を作成します。 | Go"
type: origin
token: shared-Index-NewGPUBruteForceIndex
displayed_sidebar: goSidebar

---

# NewGPUBruteForceIndex()

この関数は、GPU ハードウェアで高速化された完全検索用の GPU ブルートフォースインデックス構成を作成します。

```go
func NewGPUBruteForceIndex(metricType MetricType) Index
```

**パラメーター:**

- **[metricType](./Management-MetricType)** (*[MetricType](./Management-MetricType)*)

    類似性検索に使用する距離メトリックの種類です（例：entity.COSINE、entity.L2、entity.IP）。

**戻り値:**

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
idx := index.NewGPUBruteForceIndex(entity.COSINE)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
