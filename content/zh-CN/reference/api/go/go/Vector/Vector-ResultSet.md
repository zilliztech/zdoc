---
title: "ResultSet | Go"
slug: /go/go/Vector-ResultSet
sidebar_label: "ResultSet"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "ResultSet 实例是由 `Search()`、`HybridSearch()`、`Query()` 和 `Get()` 返回的搜索或查询结果集。它包含返回的条目数量、主键、输出字段和分数。 | Go"
type: docx
token: N4dudTInDoPuE4xPup5c0a60ngO
sidebar_position: 15
keywords: 
  - 混合向量搜索
  - 视频去重
  - 视频相似度搜索
  - 向量检索
  - Zilliz
  - Zilliz Cloud
  - 云
  - ResultSet
  - gov230
displayed_sidebar: goSidebar

---

# ResultSet

由 `Search()`、`HybridSearch()`、`Query()` 和 `Get()` 返回的搜索或查询结果集。它包含返回的条目数量、主键、输出字段和分数。

```go
type ResultSet struct {
    ResultCount  int
    GroupByValue column.Column
    IDs          column.Column
    Fields       DataSet
    AggregationBuckets []AggregationBucket
    Scores       []float32
    Recall       float32
    Err          error
}
```

**参数：**

- **ResultCount** （*int*）
返回的条目数量。

- **GroupByValue** （*column.Column*）
当 search/query 使用分组时，分组依据列的值。

- **IDs** （*column.Column*）
匹配的 Entity 的主键列。

- **Fields** （*DataSet*）
输出字段列。

- **AggregationBuckets** （*[]AggregationBucket*）
当请求聚合时，此查询的搜索聚合结果。每个 **AggregationBucket** 包含以下成员：

    - **Key** （*[]BucketKeyEntry*）

        定义此聚合桶的分组依据键条目。

    - **Count** （*int64*）

        此聚合桶中的 Entity 数量。

    - **Metrics** （*map[string]any*）

        以别名为键的计算指标值。

    - **Hits** （*[]AggregationHit*）

        配置了 `top_hits` 时，此聚合桶中排名最高的命中结果。

    - **SubGroups** （*[]AggregationBucket*）

        当请求配置了 `sub_aggregation` 时，嵌套的子聚合桶。

- **Scores** （*[]float32*）
每个匹配项与目标向量之间的距离。

- **Recall** （*float32*）
搜索结果的估计召回率（由 Zilliz Cloud 估计）。

- **Err** （*error*）
搜索错误（如有）。

**方法：**

- `GetColumn(fieldName string) column.Column`

    返回具有所提供字段名称的列。

- `Len() int`

    返回结果中的条目数量。

- `Slice(start, end int) ResultSet`

    返回结果中位于给定起始和结束索引之间的子集。

- `Unmarshal(receiver any) error`

    以基于行的方式将数据集反序列化为指向模型结构体的指针切片。请注意，此处不会反序列化 distance/score。

## 示例\{#example}

演示 ResultSet 的用法。

```go
import (
	"context"
	"fmt"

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

rs, err := cli.Query(ctx, milvusclient.NewQueryOption("quick_setup").
	WithFilter("emb_type == 3").
	WithOutputFields("id", "emb_type"))
if err != nil {
	// handle error
}

fmt.Println(rs.Len(), rs.GetColumn("id"))
```
