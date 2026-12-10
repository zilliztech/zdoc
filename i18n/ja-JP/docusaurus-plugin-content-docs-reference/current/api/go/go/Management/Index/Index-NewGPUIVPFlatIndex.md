---
title: "NewGPUIVPFlatIndex() | Go"
slug: /go/go/Index-NewGPUIVPFlatIndex
sidebar_label: "NewGPUIVPFlatIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この関数は、GPU で高速化された近似検索用の GPU IVF_FLAT インデックス構成を作成します。 | Go"
type: origin
token: shared-Index-NewGPUIVPFlatIndex
displayed_sidebar: goSidebar

---

# NewGPUIVPFlatIndex()

この関数は、GPU で高速化された近似検索用の GPU IVF_FLAT インデックス構成を作成します。

```go
func NewGPUIVPFlatIndex(metricType MetricType) Index
```

**パラメータ：**

- **[metricType](./Management-MetricType)** (*[MetricType](./Management-MetricType)*)

    類似検索に使用する距離メトリクスの種類です（例：entity.COSINE、entity.L2、entity.IP）。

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
idx := index.NewGPUIVPFlatIndex(entity.COSINE)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
