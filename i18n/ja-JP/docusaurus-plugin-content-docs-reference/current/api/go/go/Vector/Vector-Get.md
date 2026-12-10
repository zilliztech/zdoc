---
title: "Get() | Go"
slug: /go/go/Vector-Get
sidebar_label: "Get()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、プライマリキー値に基づいてエンティティを取得します。 | Go"
type: docx
token: PUZvdUzxzomdrFxCMlSc4UUqnGg
sidebar_position: 9
keywords: 
  - 質問応答システム
  - LLM-as-a-judge
  - ハイブリッドベクトル検索
  - 動画の重複排除
  - zilliz
  - zilliz cloud
  - cloud
  - Get
  - gov230
displayed_sidebar: goSidebar

---

# Get()

この操作では、プライマリキー値に基づいてエンティティを取得します。

```go
func (c *Client) Get(ctx context.Context, option QueryOption, callOptions ...grpc.CallOption) (ResultSet, error)
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewQueryOption(collectionName).
    WithFilter(expr).
    WithTemplateParam(key, val).
    WithOffset(offset).
    WithLimit(limit).
    WithOutputFields(fieldNames).
    WithConsistencyLevel(consistencyLevel).
    WithPartitions(partitionNames).
    WithIDs(ids)

result, err := client.Get(ctx, option)
```

**パラメーター:**

- **collectionName** (*string*)

    対象コレクションの名前です。

**ビルダーメソッド:**

- `WithFilter(expr string)`

    ブールフィルター式を適用して、結果を絞り込みます。

- `WithTemplateParam(key string, val any)`

    式の評価に使用するテンプレートパラメーターを設定します。

- `WithOffset(offset int)`

    一致する結果を返す前にスキップする結果数を設定します。

- `WithLimit(limit int)`

    返す結果の最大数を設定します。

- `WithOutputFields(fieldNames ...string)`

    返される結果に含めるフィールドを指定します。

- `WithConsistencyLevel(consistencyLevel [entity.ConsistencyLevel](../Collection/ConsistencyLevel.md))`

    操作の整合性レベル（Strong、Bounded、Session、Eventually）を設定します。

- `WithPartitions(partitionNames ...string)`

    操作を指定されたパーティションに限定します。

- `WithNamespace(namespace string)`

    クエリのスコープをコレクションの名前空間に設定します。

- `WithOrderByFields(fields ...string)`

    クエリ結果を指定されたスカラーフィールドで並べ替えます。各指定は `fieldName` または `fieldName:asc` / `fieldName:desc` です（デフォルトは昇順）。並べ替えフィールドを設定する場合、サーバーには明示的な limit が必要です。

- `WithIDs(ids column.Column)`

    操作の ID を設定します。

**戻り値の型:**

*[ResultSet](./Vector-ResultSet), error*

**戻り値:**

一致したエンティティとそのスコアおよびフィールドを含む、検索結果またはクエリ結果です。操作が失敗した場合はエラーを返します。

**エラー処理:**

- **error**

    失敗の詳細については、`err != nil` を確認してください。

## 例\{#example}

```go
import (
	"context"
	"fmt"
	"log"

	"github.com/milvus-io/milvus/client/v3/column"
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

rs, err := cli.Get(ctx, milvusclient.NewQueryOption("quick_setup").
	WithIDs(column.NewColumnInt64("id", []int64{1, 2, 3})))
if err != nil {
	// handle error
}

fmt.Println(rs.GetColumn("id"))
```
