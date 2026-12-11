---
title: "RBACMeta | Go"
slug: /go/go/Authentication-RBACMeta
sidebar_label: "RBACMeta"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "ユーザー、ロール、権限付与、および権限グループを含む RBAC メタデータの完全なスナップショットです。BackupRBAC/RestoreRBAC. と組み合わせて使用します。 | Go"
type: docx
token: QiqfdWnrkorbVuxiuUUcx6rznSb
sidebar_position: 18
keywords: 
  - ベクトルデータベースとは
  - ベクトルデータベースの比較
  - Faiss
  - 動画検索
  - zilliz
  - zilliz cloud
  - クラウド
  - RBACMeta
  - gov230
displayed_sidebar: goSidebar

---

# RBACMeta

ユーザー、ロール、権限付与、および権限グループを含む RBAC メタデータの完全なスナップショットです。BackupRBAC/RestoreRBAC. と組み合わせて使用します。

```go
type RBACMeta struct {
    Users []*UserInfo
    Roles []*Role
    RoleGrants []*RoleGrants
    PrivilegeGroups []*PrivilegeGroup
}
```

**パラメーター:**

- **Users** (*[]*UserInfo*)

    ユーザーです。各 **UserInfo** には次のメンバーが含まれます。

    - **Name** (*string*)

        ユーザー名です。

    - **Roles** (*[]string*)

        ユーザーに割り当てられたロールです。

    - **Password** (*string*)

        ユーザーのパスワードです。

- **Roles** (*[]*[Role](./Authentication-Role)*)

    割り当てられたロールのリストです。

- **RoleGrants** (*[]*RoleGrants*)

    ロールの権限付与です。各 **RoleGrants** には次のメンバーが含まれます。

    - **Object** (*string*)

        付与のオブジェクトタイプです（例：`Collection`）。

    - **ObjectName** (*string*)

        付与の対象となるオブジェクトの名前です。

    - **RoleName** (*string*)

        この付与を保持するロールです。

    - **GrantorName** (*string*)

        付与者の名前です。

    - **PrivilegeName** (*string*)

        付与された権限です（例：`Search` または `Insert`）。

    - **DbName** (*string*)

        付与されたオブジェクトのデータベースです。

- **PrivilegeGroups** (*[]*[PrivilegeGroup](./Authentication-PrivilegeGroup)*)

    権限グループです。

## Example\{#example}

RBACMeta の使用例を示します。

```go
import (
	"context"
	"fmt"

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

meta, err := cli.BackupRBAC(ctx, milvusclient.NewBackupRBACOption())
if err != nil {
	// handle error
}
fmt.Println(meta.Users, meta.RoleGrants)
```
