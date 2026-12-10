---
title: "CreateCollection() | Go"
slug: /go/go/Collection-CreateCollection
sidebar_label: "CreateCollection()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、`Validate()` メソッドを公開するオプション（構造体配列スキーマを含む）を自動的に検証した後、コレクションを作成します。 | Go"
type: docx
token: Jm5IdnexOoFaMpx0HqDcbXeDnGe
sidebar_position: 9
keywords: 
  - マルチモーダルベクトルデータベース検索
  - 検索拡張生成
  - 大規模言語モデル
  - ベクトル化
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - CreateCollection()
  - gov230
displayed_sidebar: goSidebar

---

# CreateCollection()

`Validate()` メソッドを公開するオプション（構造体配列スキーマを含む）を自動的に検証した後、コレクションを作成します。

```go
func (c *Client) CreateCollection(ctx context.Context, option CreateCollectionOption, callOptions ...grpc.CallOption) error
```

**パラメーター:**

- **name** (*string*)

    **[必須]**

    作成するコレクションの名前です。

- **collectionSchema** (*[entity.スキーマ](./Collection-Schema)*)

    **[必須]**

    コレクションのフィールドと設定を定義するスキーマです。

**ビルダーメソッド:**

- `WithAutoID(autoID bool)`

    Milvus が主キーを自動生成するかどうかを設定します。

- `WithShardNum(shardNum int32)`

    コレクションのシャード数を設定します。

- `WithDynamicSchema(dynamicSchema bool)`

    動的フィールドを有効または無効にします。

- `WithVarcharPK(varcharPK bool, maxLen int)`

    指定した最大長の VarChar 主キーを使用します。

- `WithIndexOptions(indexOpts ...CreateIndexOption)`

    コレクションの作成時に使用するインデックス作成オプションを設定します。

- `WithProperty(key string, value any)`

    値を文字列表現に変換した後、コレクションプロパティを設定します。

- `WithConsistencyLevel(cl [entity.ConsistencyLevel](ConsistencyLevel.md))`

    コレクションの整合性レベルを設定します。

- `WithMetricType(metricType [entity.MetricType](../Management/MetricType.md))`

    デフォルトのベクトルインデックスのメトリックタイプを設定します。

- `WithPKFieldName(name string)`

    主キーフィールドの名前を設定します。

- `WithVectorFieldName(name string)`

    ベクトルフィールドの名前を設定します。

- `WithNumPartitions(numPartitions int64)`

    パーティションキーで使用するパーティション数を設定します。

- `SimpleCreateCollectionOptions(name string, dim int64)`

    高速なコレクション設定のための適切なデフォルト値を備えた CreateCollectionOption を作成します。具体的には、`id` という名前の単一の `Int64` 主キーフィールドと、指定された次元の `vector` という名前の `FloatVector` フィールドです。

**戻り値の型:**

*error*

**戻り値:**

コレクションが作成されると nil を返します。スキーマの検証または RPC が失敗した場合はエラーを返します。

**エラーハンドリング:**

- **error**

    検証、リクエストの構築、または RPC が失敗します。失敗の詳細については、返されたエラーを確認してください。

## 例\{#example}

CreateCollection() の使用例を示します。

```go
import (
	"context"

	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{Address: "YOUR_CLUSTER_ENDPOINT"})
if err != nil {
	// handle error
}
defer cli.Close(ctx)

structSchema := entity.NewStructSchema().
	WithField(entity.NewField().WithName("text").WithDataType(entity.FieldTypeVarChar).WithMaxLength(256))

schema := entity.NewSchema().
	WithField(entity.NewField().WithName("id").WithDataType(entity.FieldTypeInt64).WithIsPrimaryKey(true)).
	WithField(entity.NewField().WithName("chunks").WithDataType(entity.FieldTypeArray).WithElementType(entity.FieldTypeStruct).WithStructSchema(structSchema))

err = cli.CreateCollection(ctx, milvusclient.NewCreateCollectionOption("books", schema))
if err != nil {
	// handle error
}
```
