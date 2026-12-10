---
title: "RevokePrivilege() | Go"
slug: /go/go/Authentication-RevokePrivilege
sidebar_label: "RevokePrivilege()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、ロールから特定の権限を取り消します。 | Go"
type: docx
token: RPbodXeOeoeiH6xVLdVcZUsenlb
sidebar_position: 21
keywords: 
  - Milvus オープンソース
  - Milvus の仕組み
  - Zilliz ベクトルデータベース
  - Zilliz データベース
  - zilliz
  - Zilliz Cloud
  - クラウド
  - RevokePrivilege
  - gov230
displayed_sidebar: goSidebar

---

# RevokePrivilege()

この操作は、ロールから特定の権限を取り消します。

```go
func (c *Client) RevokePrivilege(ctx context.Context, option RevokePrivilegeOption, callOptions ...grpc.CallOption) error
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewRevokePrivilegeOption(roleName, objectType, privilegeName, objectName).
    WithDbName(dbName)

err := client.RevokePrivilege(ctx, option)
```

**パラメーター:**

- **roleName** (*string*)

    ロールの名前です。

- **objectType** (*string*)

    権限の適用対象となるオブジェクトの種類です（例：Global、コレクション）。

- **privilegeName** (*string*)

    権限の名前です。

- **objectName** (*string*)

    権限の適用対象となるオブジェクトの名前です。

**ビルダーメソッド:**

- `WithDbName(dbName string)`

    操作に使用するデータベースを指定します。

**戻り値の型:**

*error*

**戻り値:**

成功時は nil を、失敗時は問題の内容を示すエラーを返します。

**エラーハンドリング:**

- **error**

    失敗の詳細を確認するには、`err != nil` をチェックします。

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

err = cli.RevokePrivilege(ctx, milvusclient.NewRevokePrivilegeOption("my_role", "Collection", "Search", "quick_setup"))
if err != nil {
	// handle error
}
```
