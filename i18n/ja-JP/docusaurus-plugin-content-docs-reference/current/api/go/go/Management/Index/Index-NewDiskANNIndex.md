---
title: "NewDiskANNIndex() | Go"
slug: /go/go/Index-NewDiskANNIndex
sidebar_label: "NewDiskANNIndex()"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "この関数は、大規模データセットに対するディスクベースの近似最近傍探索用の DiskANN インデックス構成を作成します。 | Go"
type: docx
token: HWG7dWY6XoKyapx5L5Mc69kLnld
sidebar_position: 6
keywords: 
  - マルチモーダル検索
  - ベクトル検索アルゴリズム
  - 質問応答システム
  - llm-as-a-judge
  - zilliz
  - zilliz cloud
  - クラウド
  - NewDiskANNIndex()
  - gov230
displayed_sidebar: goSidebar

---

# NewDiskANNIndex()

この関数は、大規模データセットに対するディスクベースの近似最近傍探索用の DiskANN インデックス構成を作成します。

```go
func NewDiskANNIndex(metricType MetricType) Index
```

**パラメーター：**

- **[metricType](./Management-MetricType)** (*[MetricType](./Management-MetricType)*)

    類似度検索に使用する距離メトリックの種類です（例：entity.COSINE、entity.L2、entity.IP）。

**戻り値：**

*[インデックス](./Index-Index)*

インデックス構成のインスタンスです。このインスタンスは、インデックスオプションを介して `CreateIndex()` に渡します。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewDiskANNIndex(entity.COSINE)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
