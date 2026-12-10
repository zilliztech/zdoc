---
title: "Insert() | Go"
slug: /go/go/Vector-Insert
sidebar_label: "Insert()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は行または列を挿入し、構造体配列の入力に対応し、この操作のクライアントテレメトリーを記録します。 | Go"
type: docx
token: NQsbdUsP8oIAbOxSnEEcKUBMnkg
sidebar_position: 11
keywords: 
  - ベクトルデータベースのチュートリアル
  - ベクトルデータベースの仕組み
  - ベクトルデータベースの比較
  - OpenAI ベクトルデータベース
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - Insert()
  - gov230
displayed_sidebar: goSidebar

---

# Insert()

行または列を挿入し、構造体配列の入力に対応し、操作のクライアントテレメトリーを記録します。

```go
func (c *Client) Insert(ctx context.Context, option InsertOption, callOptions ...grpc.CallOption) (InsertResult, error)
```

**パラメーター:**

- **collName** (*string*)

    **[必須]**

    対象コレクションの名前です。

- **rows** (*...any*)

    **[必須]**

    挿入する 1つ以上の行値です。

**ビルダーメソッド:**

- `NewColumnBasedInsertOption(collName string, columns ...column.Column)`

    列から挿入オプションを作成します。以下の `With*Column` メソッドでリクエストを構築します。

- `NewRowBasedInsertOption(collName string, rows ...any)`

    行値から挿入オプションを作成します。`WithPartition`、`WithNamespace`、`WithPartialUpdate`、`WithArrayAppend`、`WithArrayRemove`、`WithFieldPartialOp`、または `WithKeepAutoIDPk` を連結します。

- `WithColumns(columns ...column.Column)`

    指定した列を書き込みリクエストに追加します。

- `WithBoolColumn(colName string, data []bool)`

    指定した名前と値を持つ Boolean スカラー列を追加します。

- `WithInt8Column(colName string, data []int8)`

    指定した名前と値を持つ Int8 スカラー列を追加します。

- `WithInt16Column(colName string, data []int16)`

    指定した名前と値を持つ Int16 スカラー列を追加します。

- `WithInt32Column(colName string, data []int32)`

    指定した名前と値を持つ Int32 スカラー列を追加します。

- `WithInt64Column(colName string, data []int64)`

    指定した名前と値を持つ Int64 スカラー列を追加します。

- `WithVarcharColumn(colName string, data []string)`

    指定した名前と値を持つ VarChar スカラー列を追加します。

- `WithTextColumn(colName string, data []string)`

    指定した名前と値を持つ Text スカラー列を追加します。

- `WithFloatVectorColumn(colName string, dim int, data [][]float32)`

    指定した名前、次元、値を持つ float ベクトル列を追加します。

- `WithFloat16VectorColumn(colName string, dim int, data [][]float32)`

    指定された float32 ベクトルを Float16 値に変換し、結果のベクトル列を追加します。

- `WithBFloat16VectorColumn(colName string, dim int, data [][]float32)`

    指定された float32 ベクトルを BFloat16 値に変換し、結果のベクトル列を追加します。

- `WithBinaryVectorColumn(colName string, dim int, data [][]byte)`

    指定した名前、次元、値を持つバイナリベクトル列を追加します。

- `WithInt8VectorColumn(colName string, dim int, data [][]int8)`

    指定した名前、次元、値を持つ Int8 ベクトル列を追加します。

- `WithStructArrayColumn(colName string, structSchema *entity.StructSchema, rows []map[string]any)`

    行ベースのサブフィールド値から構築された構造体配列列を追加します。各行はサブフィールド名をキーとするマップであり、各値は structSchema で宣言されたスカラー型またはベクトル型と一致する必要があります。

- `WithPartition(partitionName string)`

    書き込みリクエストの対象パーティションを設定します。

- `WithNamespace(namespace string)`

    WithNamespace は、書き込みのスコープをコレクションの名前空間に限定します。プライマリキーは削除/upsert のトゥームストーンに対して引き続きコレクションスコープであるため、呼び出し元は同じコレクション内の名前空間間でプライマリキーを一意に保つ必要があります。

- `WithPartialUpdate(partialUpdate bool)`

    書き込みリクエストの部分更新動作を有効または無効にします。

- `WithArrayAppend(fieldName string)`

    WithArrayAppend は、Upsert 中に Array フィールド `fieldName` を ARRAY_APPEND セマンティクスでマージすることを宣言します。REPLACE 以外の操作が含まれる場合、サーバーは partial_update を暗黙的に有効にするため、呼び出し元は WithPartialUpdate(true) を別途呼び出す必要はありません。

- `WithArrayRemove(fieldName string)`

    WithArrayRemove は、Upsert 中に Array フィールド `fieldName` を ARRAY_REMOVE セマンティクスでマージすることを宣言します。暗黙的な partial_update の昇格については、WithArrayAppend を参照してください。

- `WithFieldPartialOp(fieldName string, op schemapb.FieldPartialUpdateOp_OpType)`

    WithFieldPartialOp は、`fieldName` という名前のフィールドに明示的な FieldPartialUpdateOp を関連付けます。上級者向けです。通常のユーザーは操作固有のヘルパー（WithArrayAppend、WithArrayRemove）を使用することをお勧めします。

- `WithKeepAutoIDPk(keepPk bool)`

    自動 ID 生成が有効な場合に、行ベースの書き込みで指定されたプライマリキー値を保持するかどうかを制御します。

**戻り値の型:**

*InsertResult, error*

**戻り値:**

挿入されたエンティティ数と ID を含む Insert 操作の結果を格納します。

```go
type InsertResult struct {
    InsertCount int64
    IDs column.Column
}
```

**パラメーター:**

- **InsertCount** (*int64*)

    影響を受けたエンティティ数です。

- **IDs** (*column.Column*)

    影響を受けたエンティティの ID です。

**エラー処理:**

- **error**

    検証、リクエストの構築、または RPC が失敗します。失敗の詳細については、返されたエラーを確認してください。

## 例\{#example}

Insert() の使用例を示します。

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
rows := []map[string]any{{"text": []string{"first", "second"}}}

result, err := cli.Insert(ctx, milvusclient.NewColumnBasedInsertOption("books").
	WithInt64Column("id", []int64{1}).
	WithStructArrayColumn("chunks", structSchema, rows))
if err != nil {
	// handle error
}
_ = result
```
