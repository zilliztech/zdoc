---
title: "SearchAggregation | Go"
slug: /go/go/Vector-SearchAggregation
sidebar_label: "SearchAggregation"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作描述 `Search()` 的一级桶聚合。使用 `NewSearchAggregation()` 创建聚合规格，并通过 `WithSearchAggregation()` 将其传递给搜索选项。 | Go"
type: docx
token: MSU5d8sIDonFYFxLv0Cc88dvnqL
sidebar_position: 25
keywords: 
  - 什么是向量嵌入
  - 向量 Database 教程
  - 向量 Database 如何工作
  - 向量 Database 对比
  - Zilliz
  - Zilliz Cloud
  - 云
  - SearchAggregation
  - gov230
displayed_sidebar: goSidebar

---

# SearchAggregation

描述 `Search()` 的一级桶聚合。使用 `NewSearchAggregation()` 创建聚合规格，并通过 `WithSearchAggregation()` 将其传递给搜索选项。

```go
type SearchAggregation struct {
    fields         []string
    size           int64
    searchSize     int64
    metrics        map[string]aggregationMetric
    order          []aggregationOrder
    topHits        *TopHits
    subAggregation *SearchAggregation
}
```

**构造函数：**

- `NewSearchAggregation(fields []string, size int)`

    创建一个搜索聚合级别。`fields` 是用于分桶的字段，`size` 是要返回的桶数。

**构建器方法：**

- `WithSearchSize(searchSize int)`

    设置此聚合级别的候选桶预算。

- `WithMetric(alias, op, fieldName string)`

    添加一个聚合指标。`op` 为 `avg`、`sum`、`count`、`min` 和 `max` 之一。

- `WithOrder(key, direction string)`

    追加一个桶排序条件。`key` 必须是指标别名或 `_count` / `_key` 之一；`direction` 为 `asc` 或 `desc`。

- `WithTopHits(topHits *TopHits)`

    设置此聚合级别的 top hits 规格。

- `WithSubAggregation(sub *SearchAggregation)`

    设置嵌套的子聚合级别。

**方法：**

- `Validate() error`

    验证聚合规格；当字段、大小、指标操作或排序键无效时返回错误。

## TopHits\{#tophits}

描述每个聚合桶内返回的代表性命中结果。

```go
type TopHits struct {
    size int64
    sort []aggregationSort
}
```

**构造函数：**

- `NewTopHits(size int)`

    创建一个 top hits 规格。

**构建器方法：**

- `WithSort(fieldName, direction string)`

    追加一个 top hits 排序条件。`direction` 为 `asc` 或 `desc`。

**方法：**

- `Validate() error`

    验证 top hits 规格。

## 示例\{#example}

```go
import (
	"context"

	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: "YOUR_CLUSTER_ENDPOINT",
})
if err != nil {
	// handle error
}
defer cli.Close(ctx)

agg := milvusclient.NewSearchAggregation([]string{"category"}, 10).
	WithMetric("avg_score", "avg", "score").
	WithOrder("_count", "desc")

resultSets, err := cli.Search(ctx, milvusclient.NewSearchOption(
	"quick_setup",
	100,
	[]entity.Vector{entity.FloatVector{0.1, 0.2, 0.3}},
).WithSearchAggregation(agg))
if err != nil {
	// handle error
}
_ = resultSets
```
