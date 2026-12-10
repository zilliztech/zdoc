---
title: "GrantPrivilege() | Go"
slug: /go/go/Authentication-GrantPrivilege
sidebar_label: "GrantPrivilege()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、オブジェクトタイプとオブジェクト名を明示する v1 API を使用してロールに権限を付与します。簡略化された v2 API を使用する場合は、`GrantPrivilegeV2()` を使用してください。 | Go"
type: docx
token: DgJjdMnqgoBVB5xd6cgcMl4VnCh
sidebar_position: 11
keywords: 
  - スパースベクトル
  - ベクトル次元
  - ANN 検索
  - ベクトル埋め込みとは
  - zilliz
  - zilliz cloud
  - クラウド
  - GrantPrivilege
  - gov230
displayed_sidebar: goSidebar

---

# GrantPrivilege()

この操作では、オブジェクトタイプとオブジェクト名を明示する v1 API を使用してロールに権限を付与します。簡略化された v2 API を使用する場合は、`GrantPrivilegeV2()` を使用してください。

```go
func (c *Client) GrantPrivilege(ctx context.Context, option GrantPrivilegeOption, callOptions ...grpc.CallOption) error
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewGrantPrivilegeOption(roleName, objectType, privilegeName, objectName).
    WithDbName(dbName)

err := client.GrantPrivilege(ctx, option)
```

**パラメーター：**

- **roleName** (*string*)

    ロールの名前です。

- **objectType** (*string*)

    権限の適用対象となるオブジェクトのタイプです（例：Global、コレクション）。

- **privilegeName** (*string*)

    権限の名前です。

- **objectName** (*string*)

    権限の適用対象となるオブジェクトの名前です。

**ビルダーメソッド：**

- `NewGrantPrivilegeOption(roleName, objectType, privilegeName, objectName string)`

    ロールに権限を付与するための新しいオプションを作成します。

- `WithDbName(dbName string)`

    操作に使用するデータベースを指定します。

**戻り値の型：**

*error*

**戻り値：**

成功した場合は nil を返し、問題が発生した場合はその内容を示すエラーを返します。

**エラー処理：**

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
	Address: milvusAddr,
})
if err != nil {
	// handle error
}

defer cli.Close(ctx)

err = cli.GrantPrivilege(ctx, milvusclient.NewGrantPrivilegeOption("my_role", "Collection", "Search", "quick_setup"))
if err != nil {
	// handle error
}
```
