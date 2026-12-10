---
title: "HybridSearch() | Go"
slug: /go/go/Vector-HybridSearch
sidebar_label: "HybridSearch()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、複数の検索リクエストを使用してコレクション内の複数のベクトルフィールドに対して ANN 検索を実行し、その後、リランカーを使用して結果を統合してランク付けします。 | Go"
type: docx
token: VneHdph9ZoSf9wxQdKBc0046nBT
sidebar_position: 10
keywords: 
  - 音声検索
  - セマンティック検索とは
  - 埋め込みモデル
  - 画像類似検索
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - HybridSearch()
  - gov230
displayed_sidebar: goSidebar

---

# HybridSearch()

この操作は、複数の検索リクエストを使用してコレクション内の複数のベクトルフィールドに対して ANN 検索を実行し、その後、リランカーを使用して結果を統合してランク付けします。

```go
func (c *Client) HybridSearch(ctx context.Context, option HybridSearchOption, callOptions ...grpc.CallOption) ([]ResultSet, error)
```

## リクエスト構文\{#request-syntax}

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

**パラメーター：**

- **collectionName** (*string*)

    対象コレクションの名前です。

- **limit** (*int*)

    リランク後に返す結果の最大数です。

- **annRequests** (*...*AnnRequest*)

    `NewAnnRequest` で作成された、ベクトルフィールドごとの 1 つ以上の ANN 検索リクエストです。

**ビルダーメソッド：**

- `NewHybridSearchOption(collectionName string, limit int, annRequests ...*AnnRequest)`

    ハイブリッド検索用の新しいオプションを作成します。各サブリクエストは `NewAnnRequest(annField, limit, vectors...)` で構築します。

- `NewAnnRequest(annField string, limit int, vectors ...entity.Vector)`

    単一のベクトルフィールドに対する ANN 検索サブリクエストを作成します。

- `WithConsistencyLevel(cl [entity.ConsistencyLevel](../Collection/ConsistencyLevel.md))`

    検索の整合性レベルを設定します。

- `WithPartitions(partitions ...string)`

    検索を指定されたパーティションに制限します。

- `WithPartitons(partitions ...string)`

    非推奨：タイプミスです。代わりに WithPartitions を使用してください。

- `WithNamespace(namespace string)`

    検索対象の名前空間を指定します。

- `WithOutputFields(outputFields ...string)`

    結果セット内で返すフィールドを指定します。

- `WithReranker(reranker [Reranker](Reranker.md))`

    フィールドごとの結果を統合してランク付けするために使用するリランカーを設定します。リランカーを作成するには、`NewRRFReranker()` または `NewWeightedReranker()` を使用します。

- `WithFunctionRerankers(functionReranker *[entity.Function](../Collection/Function.md))`

    サーバー上のハイブリッド検索の各レッグにスコアリング [Function](./Collection-Function) を適用します。

- `WithFunctionScore(fs *[entity.FunctionScore](../Collection/FunctionScore.md))`

    検索の [FunctionScore](./Collection-FunctionScore)（関数と、ブーストモードなどのスコアオプション）を設定します。

- `WithOffset(offset int)`

    一致する結果を返す前にスキップする結果数を設定します。

**戻り値の型：**

*[]*[ResultSet](./Vector-ResultSet), error*

**戻り値：**

一致したエンティティのスコアとフィールドを含む検索結果です。操作に失敗した場合はエラーを返します。

**エラー処理：**

- **error**

    失敗の詳細については、`err != nil` を確認してください。

## 例\{#example}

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
