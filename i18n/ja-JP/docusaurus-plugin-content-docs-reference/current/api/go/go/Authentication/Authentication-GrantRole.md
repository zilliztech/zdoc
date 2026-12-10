---
title: "GrantRole() | Go"
slug: /go/go/Authentication-GrantRole
sidebar_label: "GrantRole()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、ユーザーにロールを付与します。 | Go"
type: docx
token: PXoWdX9cPoJapOxK9kbcE2S6nVh
sidebar_position: 13
keywords: 
  - sentence transformers
  - レコメンダーシステム
  - 情報検索
  - 次元削減
  - zilliz
  - Zilliz Cloud
  - クラウド
  - GrantRole
  - gov230
displayed_sidebar: goSidebar

---

# GrantRole()

この操作は、ユーザーにロールを付与します。

```go
func (c *Client) GrantRole(ctx context.Context, opt GrantRoleOption, callOpts ...grpc.CallOption) error
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewGrantRoleOption(userName, roleName)

err := client.GrantRole(ctx, option)
```

**パラメーター:**

- **userName** (*string*)

    ユーザーの名前です。

- **roleName** (*string*)

    ロールの名前です。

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

err = cli.GrantRole(ctx, milvusclient.NewGrantRoleOption("my_user", "my_role"))
if err != nil {
	// handle error
}
```
