---
title: "NewGPUIVPPQIndex() | Go"
slug: /go/go/Index-NewGPUIVPPQIndex
sidebar_label: "NewGPUIVPPQIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この関数は、プロダクト量子化を使用した GPU 高速検索用の GPU IVF_PQ インデックス構成を作成します。 | Go"
type: origin
token: shared-Index-NewGPUIVPPQIndex
displayed_sidebar: goSidebar

---

# NewGPUIVPPQIndex()

この関数は、プロダクト量子化を使用した GPU 高速検索用の GPU IVF_PQ インデックス構成を作成します。

```go
func NewGPUIVPPQIndex(metricType MetricType) Index
```

**パラメーター：**

- **[metricType](./Management-MetricType)** (*[MetricType](./Management-MetricType)*)

    類似検索に使用する距離メトリクスの種類です（例：entity.COSINE、entity.L2、entity.IP）。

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
idx := index.NewGPUIVPPQIndex(entity.COSINE)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
