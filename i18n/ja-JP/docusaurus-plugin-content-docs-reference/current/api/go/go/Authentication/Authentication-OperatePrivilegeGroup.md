---
title: "OperatePrivilegeGroup() | Go"
slug: /go/go/Authentication-OperatePrivilegeGroup
sidebar_label: "OperatePrivilegeGroup()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、低レベルの v2 API を使用して、権限グループに対して権限を追加または削除します。 | Go"
type: docx
token: GCIadDUe1o31qKx66HCcLL3FnPf
sidebar_position: 29
keywords: 
  - Milvus オープンソース
  - Milvus の仕組み
  - Zilliz ベクトルデータベース
  - Zilliz データベース
  - zilliz
  - zilliz cloud
  - クラウド
  - OperatePrivilegeGroup
  - gov230
displayed_sidebar: goSidebar

---

# OperatePrivilegeGroup()

この操作では、低レベルの v2 API を使用して、権限グループに対して権限を追加または削除します。非推奨です。代わりに `AddPrivilegesToGroup()` または `RemovePrivilegesFromGroup()` を使用してください。

```go
func (c *Client) OperatePrivilegeGroup(ctx context.Context, option OperatePrivilegeGroupOption, callOptions ...grpc.CallOption) error
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewOperatePrivilegeGroupOption(groupName, privileges, operateType)

err := client.OperatePrivilegeGroup(ctx, option)
```

**パラメーター:**

- **groupName** (*string*)

    権限グループの名前です。

- **privileges** (*[]*milvuspb.PrivilegeEntity*)

    グループに追加する権限、またはグループから削除する権限です。

- **operateType** (*milvuspb.OperatePrivilegeGroupType*)

    実行する操作（指定した権限の追加または削除）です。

**ビルダーメソッド:**

- `NewOperatePrivilegeGroupOption(groupName string, privileges []*milvuspb.PrivilegeEntity, operateType milvuspb.OperatePrivilegeGroupType)`

    権限グループに権限を追加または削除するための新しいオプションを作成します。非推奨です。代わりに `NewAddPrivilegesToGroupOption` または `NewRemovePrivilegesFromGroupOption` を使用してください。

**戻り値の型:**

*error*

**戻り値:**

成功時は nil を返し、失敗時は問題の内容を示すエラーを返します。

**エラーハンドリング:**

- **error**

    失敗の詳細については、`err != nil` を確認してください。

## 例\{#example}

```go
import (
	"context"

	"github.com/milvus-io/milvus-proto/go-api/v3/milvuspb"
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

privileges := []*milvuspb.PrivilegeEntity{
	{Name: "Search"},
}

err = cli.OperatePrivilegeGroup(ctx, milvusclient.NewOperatePrivilegeGroupOption("my_priv_group", privileges, milvuspb.OperatePrivilegeGroupType_AddPrivilegesToGroup))
if err != nil {
	// handle error
}
```
