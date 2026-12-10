---
title: "AlterDatabaseProperties() | Go"
slug: /go/go/Database-AlterDatabaseProperties
sidebar_label: "AlterDatabaseProperties()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、既存のデータベースのプロパティを変更します。 | Go"
type: docx
token: P66AdsWbooIL47xykGkcsI5ZnAg
sidebar_position: 1
keywords: 
  - ナレッジベース
  - 自然言語処理
  - AI チャットボット
  - コサイン距離
  - zilliz
  - zilliz cloud
  - クラウド
  - AlterDatabaseProperties
  - gov230
displayed_sidebar: goSidebar

---

# AlterDatabaseProperties()

この操作は、既存のデータベースのプロパティを変更します。

```go
func (c *Client) AlterDatabaseProperties(ctx context.Context, option AlterDatabasePropertiesOption, callOptions ...grpc.CallOption) error
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewAlterDatabasePropertiesOption(dbName).
    WithProperty(key, value)

err := client.AlterDatabaseProperties(ctx, option)
```

**パラメーター:**

- **option** (*AlterDatabasePropertiesOption*)

    データベースのプロパティを変更するためのオプションです。構築には `NewAlterDatabasePropertiesOption` を使用します。

**ビルダーメソッド:**

- `NewAlterDatabasePropertiesOption(dbName string)`

    データベースのプロパティを変更するためのオプションを作成します。`dbName` は、プロパティを変更するデータベースを指定します。

- `WithProperty(key string, value any)`

    値を文字列表現に変換してから、データベースプロパティのキーと値のペアを設定します。

**戻り値の型:**

*error*

**戻り値:**

データベースのプロパティの変更後、nil を返します。操作に失敗した場合は、エラーを返します。

**エラー処理:**

- **error**

    リクエストの構築または RPC が失敗します。失敗の詳細は、`err != nil` で確認してください。

## 例\{#example}

```go
import (
	"context"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{Address: "YOUR_CLUSTER_ENDPOINT"})
if err != nil {
	// handle error
}
defer cli.Close(ctx)

err = cli.AlterDatabaseProperties(ctx, milvusclient.NewAlterDatabasePropertiesOption("test_db").
	WithProperty("database.replica.number", "2"))
if err != nil {
	// handle error
}
```
