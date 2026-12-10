---
title: "Query() | Go"
slug: /go/go/Vector-Query
sidebar_label: "Query()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、ブールフィルター式に一致するエンティティを取得します。 | Go"
type: docx
token: KwEzdcoZ6o2rkgxUAp4ct66nnDf
sidebar_position: 13
keywords: 
  - 動画検索
  - AI ハルシネーション
  - AI エージェント
  - セマンティック検索
  - zilliz
  - zilliz cloud
  - クラウド
  - Query
  - gov230
displayed_sidebar: goSidebar

---

# Query()

この操作は、ブールフィルター式に一致するエンティティを取得します。

```go
func (c *Client) Query(ctx context.Context, option QueryOption, callOptions ...grpc.CallOption) (ResultSet, error)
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

result, err := client.Query(ctx, option)
```

**パラメーター:**

- **collectionName** (*string*)

    対象コレクションの名前です。

**ビルダーメソッド:**

- `WithFilter(expr string)`

    結果を絞り込むためにブールフィルター式を適用します。

- `WithTemplateParam(key string, val any)`

    式の評価用のテンプレートパラメーターを設定します。

- `WithOffset(offset int)`

    一致した結果を返す前にスキップする結果の数を設定します。

- `WithLimit(limit int)`

    返す結果の最大数を設定します。

- `WithOutputFields(fieldNames ...string)`

    返される結果に含めるフィールドを指定します。

- `WithConsistencyLevel(consistencyLevel [entity.ConsistencyLevel](../Collection/ConsistencyLevel.md))`

    操作の整合性レベル（Strong、Bounded、Session、Eventually）を設定します。

- `WithPartitions(partitionNames ...string)`

    操作を指定したパーティションに限定します。

- `WithNamespace(namespace string)`

    クエリの対象をコレクションの名前空間に限定します。

- `WithOrderByFields(fields ...string)`

    指定したスカラーフィールドでクエリ結果を並べ替えます。各指定は `fieldName` または `fieldName:asc` / `fieldName:desc` です（デフォルトは昇順）。並べ替えフィールドが設定されている場合、サーバーでは明示的な limit が必要です。

- `WithIDs(ids column.Column)`

    操作の ID を設定します。

**戻り値の型:**

*[ResultSet](./Vector-ResultSet), error*

**戻り値:**

一致したエンティティをスコアおよびフィールドとともに含む検索またはクエリの結果です。操作が失敗した場合はエラーを返します。

**エラー処理:**

- **error**

    失敗の詳細については、`err != nil` を確認してください。

## 例\{#example}

```go
import (
	"context"
	"fmt"
	"log"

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

rs, err := cli.Query(ctx, milvusclient.NewQueryOption("quick_setup").
	WithFilter("emb_type == 3").
	WithOutputFields("id", "emb_type"))
if err != nil {
	// handle error
}

fmt.Println(rs.GetColumn("id"))
```
