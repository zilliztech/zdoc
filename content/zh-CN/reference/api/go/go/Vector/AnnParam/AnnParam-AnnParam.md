---
title: "AnnParam | Go"
slug: /go/go/AnnParam-AnnParam
sidebar_label: "AnnParam"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "用于近似最近邻搜索参数的接口。使用 NewCustomAnnParam() 创建可配置的实例。 | Go"
type: docx
token: XV3adWSVho0zgfx6CZDc30GAnMc
sidebar_position: 1
keywords: 
  - 大语言模型
  - 向量化
  - k 近邻算法
  - ANNS
  - Zilliz
  - Zilliz Cloud
  - 云
  - AnnParam
  - gov230
displayed_sidebar: goSidebar

---

# AnnParam

用于近似最近邻搜索参数的接口。使用 NewCustomAnnParam() 创建可配置的实例。

```go
type AnnParam interface {
    Params() map[string]any
}
```

**方法：**

- `Params() map[string]any`

    以键值映射的形式返回搜索参数。

- `WithRadius(radius float64)`

    设置范围搜索的半径。

- `WithRangeFilter(rangeFilter float64)`

    设置范围搜索的范围过滤边界。

- `WithExtraParam(key string, value any)`

    添加任意的额外搜索参数键值对。

## 示例\{#example}

```go
import (
    "context"
    "fmt"

    "github.com/milvus-io/milvus/client/v3/entity"
    "github.com/milvus-io/milvus/client/v3/index"
    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

milvusAddr := "YOUR_CLUSTER_ENDPOINT"

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
    Address: milvusAddr,
})
if err != nil {
    // handle error
}

defer cli.Close(ctx)

queryVector := []float32{0.3580376395471989, -0.6023495712049978, 0.18414012509913835, -0.26286205330961354, 0.9029438446296592}

// Create AnnParam for HNSW search (ef controls recall vs speed)
annParam := index.NewHNSWAnnParam(64) // ef = 64

results, err := cli.Search(ctx, milvusclient.NewSearchOption(
    "my_collection", 10, []entity.Vector{entity.FloatVector(queryVector)},
).WithAnnParam(annParam))
if err != nil {
    // handle error
}
fmt.Println(results)
```
