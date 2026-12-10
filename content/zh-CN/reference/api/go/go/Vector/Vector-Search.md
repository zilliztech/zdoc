---
title: "Search() | Go"
slug: /go/go/Vector-Search
sidebar_label: "Search()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会在指定的 Collection 上执行近似最近邻（ANN）搜索。您可以使用 `NewSearchOption` 进行基于向量的搜索，或使用 `NewSearchByIDsOption` 按主键 ID 进行搜索。 | Go"
type: docx
token: YKm9dpXcVoy277xHVT2cIymfnRj
sidebar_position: 17
keywords: 
  - 向量索引
  - 开源向量 Database
  - 开源向量数据库
  - 向量 Database 示例
  - Zilliz
  - Zilliz Cloud
  - 云
  - Search()
  - gov230
displayed_sidebar: goSidebar

---

# Search()

此操作会在指定的 Collection 上执行近似最近邻（ANN）搜索。您可以使用 `NewSearchOption` 进行基于向量的搜索，或使用 `NewSearchByIDsOption` 按主键 ID 进行搜索。

```go
func (c *Client) Search(ctx context.Context, option SearchOption, callOptions ...grpc.CallOption) ([]ResultSet, error)
```

## 请求语法\{#request-syntax}

**向量搜索：**

```go
option := milvusclient.NewSearchOption(collectionName, limit, vectors).
    WithPartitions(partitionNames).
    WithFilter(expr).
    WithTemplateParam(key, val).
    WithOffset(offset).
    WithOutputFields(fieldNames).
    WithConsistencyLevel(consistencyLevel).
    WithANNSField(annsField).
    WithGroupByField(groupByField).
    WithGroupSize(groupSize).
    WithStrictGroupSize(strictGroupSize).
    WithIgnoreGrowing(ignoreGrowing).
    WithAnnParam(ap).
    WithSearchParam(key, value).
    WithFunctionReranker(fr)

resultSets, err := cli.Search(ctx, option)
```

**按主键 ID 搜索：**

```go
option := milvusclient.NewSearchByIDsOption(collectionName, limit, ids).
    WithPartitions(partitionNames).
    WithFilter(expr).
    WithOutputFields(fieldNames)

resultSets, err := cli.Search(ctx, option)
```

**参数：**

- **option** (*SearchOption*)

    搜索选项。进行向量搜索时使用 `NewSearchOption`，进行基于主键的搜索时使用 `NewSearchByIDsOption`。

**构建器方法：**

- `NewSearchOption(collectionName string, limit int, vectors []entity.Vector)`
此方法为基于向量的 ANN 搜索创建搜索选项。

- `NewSearchByIDsOption(collectionName string, limit int, ids column.Column)`
此方法创建一个搜索选项，用于按主键 ID 查找 Entity。

- `WithPartitions(partitionNames ...string)`
此方法将搜索限制在指定的 Partition 名称范围内。

- `WithNamespace(namespace string)`
此方法将搜索范围限定到一个 Collection 命名空间。

- `WithFilter(expr string)`
此方法对搜索结果应用布尔表达式筛选。

- `WithTemplateParam(key string, val any)`
此方法设置用于表达式求值的模板参数。

- `WithOffset(offset int)`
此方法设置返回匹配结果前要跳过的结果数。

- `WithOutputFields(fieldNames ...string)`
此方法指定要在结果集中返回的字段。

- `WithConsistencyLevel(consistencyLevel [entity.ConsistencyLevel](../Collection/ConsistencyLevel.md))`
此方法设置搜索的一致性级别。

- `WithANNSField(annsField string)`
当 Collection 包含多个向量字段时，此方法指定要在哪个向量字段上搜索。

- `WithGroupByField(groupByField string)`
此方法按指定字段对搜索结果进行分组。

- `WithGroupSize(groupSize int)`
启用分组时，此方法设置每组返回的结果数。

- `WithStrictGroupSize(strictGroupSize bool)`
此方法强制执行严格的组大小限制。

- `WithIgnoreGrowing(ignoreGrowing bool)`
此方法在搜索期间忽略正在增长的 Segment。

- `WithAnnParam(ap [index.AnnParam](AnnParam/AnnParam.md))`
此方法设置近似最近邻搜索参数（例如 nprobe、ef）。

- `WithSearchParam(key, value string)`
此方法设置自定义搜索参数键值对。

- `WithFunctionReranker(fr *[entity.Function](../Collection/Function.md))`
此方法对搜索结果应用基于函数的重排器。

- `WithFunctionScore(fs *[entity.FunctionScore](../Collection/FunctionScore.md))`
此方法设置搜索的 [FunctionScore](./Collection-FunctionScore)（函数以及 boost 模式等评分选项）。

- `WithSearchAggregation(agg *[SearchAggregation](SearchAggregation.md))`
此方法为搜索设置 [SearchAggregation](./Vector-SearchAggregation) 规范。此设置与分组和偏移量设置互斥。

**返回类型：**

*[]*[ResultSet](./Vector-ResultSet), error*

**返回：**

返回包含匹配 Entity 及其分数和字段的搜索或查询结果。如果操作失败，则返回错误。

**错误处理：**

- **error**

    检查 err != nil 以获取失败详情。

## 示例\{#example}

```go
import (
	"context"
	"log"

	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

milvusAddr := "YOUR_CLUSTER_ENDPOINT"
token := "YOUR_CLUSTER_TOKEN"

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: milvusAddr,
	APIKey:  token,
})
if err != nil {
	log.Fatal("failed to connect to milvus server: ", err.Error())
}

defer cli.Close(ctx)

queryVector := []float32{0.3580376395471989, -0.6023495712049978, 0.18414012509913835, -0.26286205330961354, 0.9029438446296592}

resultSets, err := cli.Search(ctx, milvusclient.NewSearchOption(
	"quick_setup", // collectionName
	3,             // limit
	[]entity.Vector{entity.FloatVector(queryVector)},
))
if err != nil {
	log.Fatal("failed to perform basic ANN search collection: ", err.Error())
}

for _, resultSet := range resultSets {
	log.Println("IDs: ", resultSet.IDs)
	log.Println("Scores: ", resultSet.Scores)
}
```
