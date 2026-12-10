---
title: "HasCollection() | Go"
slug: /go/go/Collection-HasCollection
sidebar_label: "HasCollection()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、接続先の Milvus インスタンスにコレクションが存在するかどうかを確認します。 | Go"
type: docx
token: T0tQdxsOBolMhFxvjTZcukxHnqh
sidebar_position: 19
keywords: 
  - Milvus オープンソース
  - Milvus の仕組み
  - Zilliz ベクトルデータベース
  - Zilliz データベース
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - HasCollection
  - gov230
displayed_sidebar: goSidebar

---

# HasCollection()

この操作は、接続先の Milvus インスタンスにコレクションが存在するかどうかを確認します。

```go
func (c *Client) HasCollection(ctx context.Context, option HasCollectionOption, callOptions ...grpc.CallOption) (has bool, err error)
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewHasCollectionOption(collectionName)

result, err := client.HasCollection(ctx, option)
```

**パラメーター：**

- **option** (*HasCollectionOption*)

    コレクションを確認するためのオプションです。構築には `NewHasCollectionOption` を使用します。

**ビルダーメソッド：**

- `NewHasCollectionOption(name string)`

    コレクションが存在するかどうかを確認するためのオプションを作成します。`name` では、確認対象のコレクションを指定します。

**戻り値の型：**

*has bool, err error*

**戻り値：**

コレクションが存在するかどうかを示すブール値です。操作に失敗した場合はエラーを返します。

**エラー処理：**

- **error**

    失敗の詳細については、`err != nil` を確認してください。

## 例\{#example}

```go
import (
	"context"
	"fmt"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{Address: "YOUR_CLUSTER_ENDPOINT"})
if err != nil {
	// handle error
}
defer cli.Close(ctx)

result, err := cli.HasCollection(ctx, milvusclient.NewHasCollectionOption("books"))
if err != nil {
	// handle error
}
fmt.Println(result)
```
