---
title: "HybridSearch() | Go"
slug: /go/go/Vector-HybridSearch
sidebar_label: "HybridSearch()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会使用多个搜索请求对 Collection 中的多个向量字段执行 ANN 搜索，然后使用重排器合并结果并对其进行排序。 | Go"
type: docx
token: VneHdph9ZoSf9wxQdKBc0046nBT
sidebar_position: 10
keywords: 
  - 音频搜索
  - 什么是语义搜索
  - 嵌入模型
  - 图像相似度搜索
  - zilliz
  - Zilliz Cloud
  - 云
  - HybridSearch()
  - gov230
displayed_sidebar: goSidebar

---

# HybridSearch()

此操作会使用多个搜索请求对 Collection 中的多个向量字段执行 ANN 搜索，然后使用重排器合并结果并对其进行排序。

```go
func (c *Client) HybridSearch(ctx context.Context, option HybridSearchOption, callOptions ...grpc.CallOption) ([]ResultSet, error)
```

## 请求语法\{#request-syntax}

```go
annReq1 := milvusclient.NewAnnRequest("dense_vector", 10, denseVectors...)
annReq2 := milvusclient.NewAnnRequest("sparse_vector", 10, sparseVectors...)

option := milvusclient.NewHybridSearchOption(collectionName, 10, annReq1, annReq2).
    WithPartitions(partitionNames).
    WithNamespace(namespace).
    WithOutputFields(outputFields).
    WithConsistencyLevel(consistencyLevel).
    WithReranker(reranker).
    WithOffset(offset)

resultSets, err := cli.HybridSearch(ctx, option)
```

**参数：**

- **collectionName** （*string*）

    目标 Collection 的名称。

- **limit** （*int*）

    重排后返回的最大结果数。

- **annRequests** （*...*AnnRequest*）

    一个或多个按向量字段划分的 ANN 搜索请求，使用 `NewAnnRequest` 创建。

**构建器方法：**

- `NewHybridSearchOption(collectionName string, limit int, annRequests ...*AnnRequest)`

    为混合搜索创建新选项。使用 `NewAnnRequest(annField, limit, vectors...)` 构建每个子请求。

- `NewAnnRequest(annField string, limit int, vectors ...entity.Vector)`

    为单个向量字段创建 ANN 搜索子请求。

- `WithConsistencyLevel(cl [entity.ConsistencyLevel](../Collection/ConsistencyLevel.md))`

    设置搜索的一致性级别。

- `WithPartitions(partitions ...string)`

    将搜索范围限制为指定的 Partition。

- `WithPartitons(partitions ...string)`

    已弃用：拼写错误，请改用 WithPartitions。

- `WithNamespace(namespace string)`

    指定要在其中搜索的命名空间。

- `WithOutputFields(outputFields ...string)`

    指定要在结果集中返回哪些字段。

- `WithReranker(reranker [Reranker](Reranker.md))`

    设置用于合并各字段结果并对其进行排序的重排器。可使用 `NewRRFReranker()` 或 `NewWeightedReranker()` 创建一个重排器。

- `WithFunctionRerankers(functionReranker *[entity.Function](../Collection/Function.md))`

    在服务器端为混合搜索的每一路应用评分 [Function](./Collection-Function)。

- `WithFunctionScore(fs *[entity.FunctionScore](../Collection/FunctionScore.md))`

    设置搜索 [FunctionScore](./Collection-FunctionScore)（函数以及 boost 模式等评分选项）。

- `WithOffset(offset int)`

    设置返回匹配项之前要跳过的结果数。

**返回类型：**

*[]*[ResultSet](./Vector-ResultSet), error*

**返回：**

搜索结果包含带有评分和字段的匹配 Entity。如果操作失败，则返回错误。

**错误处理：**

- **error**

    检查 `err != nil` 以获取失败详情。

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

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: milvusAddr,
})
if err != nil {
	log.Fatal("failed to connect to milvus server: ", err.Error())
}

defer cli.Close(ctx)

denseVectors := []entity.Vector{entity.FloatVector([]float32{0.3580376395471989, -0.6023495712049978, 0.18414012509913835})}
sparse, err := entity.NewSliceSparseEmbedding([]uint32{1, 2}, []float32{0.5, 0.3})
if err != nil {
	log.Fatal("failed to construct sparse embedding: ", err.Error())
}
sparseVectors := []entity.Vector{sparse}

denseReq := milvusclient.NewAnnRequest("dense_vector", 10, denseVectors...)
sparseReq := milvusclient.NewAnnRequest("sparse_vector", 10, sparseVectors...)

resultSets, err := cli.HybridSearch(ctx, milvusclient.NewHybridSearchOption(
	"quick_setup", // collectionName
	10,            // limit
	denseReq, sparseReq,
))
if err != nil {
	log.Fatal("failed to perform hybrid search: ", err.Error())
}

for _, resultSet := range resultSets {
	log.Println("IDs: ", resultSet.IDs)
	log.Println("Scores: ", resultSet.Scores)
}
```
