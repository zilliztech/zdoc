---
title: "CreateUser() | Go"
slug: /go/go/Authentication-CreateUser
sidebar_label: "CreateUser()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、ユーザー名とパスワードを使用して新しいユーザーを作成します。 | Go"
type: docx
token: OgksdyybIol0ZuxfGk5cptU6nQf
sidebar_position: 5
keywords: 
  - オープンソースベクトルデータベース
  - ベクトルデータベースの例
  - RAG ベクトルデータベース
  - ベクトルデータベースとは
  - zilliz
  - Zilliz Cloud
  - クラウド
  - CreateUser
  - gov230
displayed_sidebar: goSidebar

---

# CreateUser()

この操作では、ユーザー名とパスワードを使用して新しいユーザーを作成します。

```go
func (c *Client) CreateUser(ctx context.Context, opt CreateUserOption, callOpts ...grpc.CallOption) error
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewCreateUserOption(userName, password)

err := client.CreateUser(ctx, option)
```

**パラメーター：**

- **userName** (*string*)

    ユーザーの名前です。

- **password** (*string*)

    ユーザーのパスワードです。

**ビルダーメソッド：**

- `NewCreateUserOption(userName string, password string)`

    指定したユーザー名とパスワードの新しいユーザーオプションを作成します。

- `WithDescription(description string)`

    ユーザーの説明を設定します。

**戻り値の型：**

*error*

**戻り値：**

成功した場合は nil を返し、問題が発生した場合はその内容を示すエラーを返します。

**エラーハンドリング：**

- **error**

    失敗の詳細については、`err != nil` を確認します。

## 例\{#example}

```go
import (
	"context"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: "YOUR_CLUSTER_ENDPOINT",
})
if err != nil {
	// handle error
}
defer cli.Close(ctx)

err = cli.CreateUser(ctx, milvusclient.NewCreateUserOption("my_user", "P@ssw0rd"))
if err != nil {
	// handle error
}
```
