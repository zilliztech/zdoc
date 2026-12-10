---
title: "AddCollectionField() | Go"
slug: /go/go/Collection-AddCollectionField
sidebar_label: "AddCollectionField()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、サーバー上のコレクションスキーマを変更して既存のコレクションに NULL 許容フィールドを追加し、その後、そのコレクションのクライアント側コレクションキャッシュを削除します。 | Go"
type: docx
token: NmAwdxspJop8U0xi2DPcNYpmnBe
sidebar_position: 1
keywords: 
  - AI チャットボット
  - コサイン距離
  - ベクトルデータベースとは
  - ベクトルデータベース
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - AddCollectionField()
  - gov230
displayed_sidebar: goSidebar

---

# AddCollectionField()

クライアントでフィールドオプションを検証した後、既存のコレクションに NULL 許容フィールドを追加します。

```go
func (c *Client) AddCollectionField(ctx context.Context, opt AddCollectionFieldOption, callOpts ...grpc.CallOption) error
```

**パラメーター:**

- **collectionName** (*string*)

    **[必須]**

    フィールドの追加先となるコレクションの名前です。

- **field** (*[entity.Field](./Collection-Field)*)

    **[必須]**

    追加するフィールドの定義です。ベクトルフィールドは NULL 許容である必要があります。

**戻り値の型:**

*error*

**戻り値:**

フィールドが追加されると nil を返します。クライアント側の検証または RPC が失敗した場合はエラーを返します。

**エラーハンドリング:**

- **error**

    検証、リクエストの構築、または RPC が失敗します。失敗の詳細については、返されたエラーを確認してください。

## 例\{#example}

AddCollectionField() の使用例を示します。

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

field := entity.NewField().
	WithName("new_field").
	WithDataType(entity.FieldTypeInt64).
	WithNullable(true)

err = cli.AddCollectionField(ctx, milvusclient.NewAddCollectionFieldOption("books", field))
if err != nil {
	// handle error
}
```
