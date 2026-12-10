---
title: "CreateRole() | Go"
slug: /go/go/Authentication-CreateRole
sidebar_label: "CreateRole()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、アクセス制御用の新しいロールを作成します。 | Go"
type: docx
token: P8PRdHt2soM6rfxHbJacm4iWnYf
sidebar_position: 4
keywords: 
  - 情報検索
  - 次元削減
  - HNSW アルゴリズム
  - ベクトル類似検索
  - zilliz
  - Zilliz Cloud
  - クラウド
  - CreateRole
  - gov230
displayed_sidebar: goSidebar

---

# CreateRole()

この操作では、アクセス制御用の新しいロールを作成します。

```go
func (c *Client) CreateRole(ctx context.Context, opt CreateRoleOption, callOpts ...grpc.CallOption) error
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewCreateRoleOption(roleName)

err := client.CreateRole(ctx, option)
```

**パラメーター:**

- **roleName** (*string*)

    ロールの名前です。

**ビルダーメソッド:**

- `NewCreateRoleOption(roleName string)`

    指定したロール名の新しいロールオプションを作成します。

- `WithDescription(description string)`

    ロールの説明を設定します。

**戻り値の型:**

*error*

**戻り値:**

成功した場合は nil を返し、失敗した場合は原因を示すエラーを返します。

**エラー処理:**

- **error**

    失敗の詳細については、`err != nil` を確認してください。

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

err = cli.CreateRole(ctx, milvusclient.NewCreateRoleOption("my_role"))
if err != nil {
	// handle error
}
```
