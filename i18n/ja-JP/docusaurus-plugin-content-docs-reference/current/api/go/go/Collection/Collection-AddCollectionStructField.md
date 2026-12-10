---
title: "AddCollectionStructField() | Go"
slug: /go/go/Collection-AddCollectionStructField
sidebar_label: "AddCollectionStructField()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "クライアントでフィールドオプションを検証した後、既存のコレクションに構造体配列フィールドを追加します。 | Go"
type: docx
token: ZSsxdrxftoPHDhxu0u6c8j2Fntm
sidebar_position: 26
keywords: 
  - コンテキストウィンドウ
  - 自然言語検索
  - 類似検索
  - マルチモーダル RAG
  - zilliz
  - zilliz cloud
  - cloud
  - AddCollectionStructField
  - gov230
displayed_sidebar: goSidebar

---

# AddCollectionStructField()

クライアントでフィールドオプションを検証した後、既存のコレクションに構造体配列フィールドを追加します。

```go
func (c *Client) AddCollectionStructField(ctx context.Context, opt AddCollectionStructFieldOption, callOpts ...grpc.CallOption) error
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewAddCollectionStructFieldOption(collectionName, field)

err := client.AddCollectionStructField(ctx, option)
```

**パラメーター:**

- **option** (*AddCollectionStructFieldOption*)

    構造体配列フィールドを追加するためのオプションです。`NewAddCollectionStructFieldOption` を使用して構築します。

**ビルダーメソッド:**

- `NewAddCollectionStructFieldOption(collectionName string, field *[entity.Field](Field.md))`

    構造体配列フィールドを追加するためのオプションを作成します。フィールドでは、Struct 要素型の Array データ型を使用し、構造体スキーマを含める必要があります。`collectionName` はコレクションを指定し、`field` は追加するフィールドを定義します。

**戻り値の型:**

*error*

**戻り値:**

フィールドが追加されると nil を返します。クライアント側の検証または RPC が失敗した場合はエラーを返します。

**エラーハンドリング:**

- **error**

    検証、リクエストの構築、または RPC が失敗します。失敗の詳細については、`err != nil` を確認してください。

## 例\{#example}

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
	WithField(entity.NewField().WithName("title").WithDataType(entity.FieldTypeVarChar).WithMaxLength(256))

field := entity.NewField().
	WithName("chunks").
	WithDataType(entity.FieldTypeArray).
	WithElementType(entity.FieldTypeStruct).
	WithStructSchema(structSchema)

err = cli.AddCollectionStructField(ctx, milvusclient.NewAddCollectionStructFieldOption("books", field))
if err != nil {
	// handle error
}
```
