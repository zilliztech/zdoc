---
title: "RBACMeta | Go"
slug: /go/go/Authentication-RBACMeta
sidebar_label: "RBACMeta"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "RBAC 元数据的完整快照，包括用户、角色、授权和权限组。适用于 BackupRBAC/RestoreRBAC. | Go"
type: docx
token: QiqfdWnrkorbVuxiuUUcx6rznSb
sidebar_position: 18
keywords: 
  - 什么是向量数据库
  - 向量数据库比较
  - Faiss
  - 视频搜索
  - Zilliz
  - zilliz cloud
  - 云
  - RBACMeta
  - gov230
displayed_sidebar: goSidebar

---

# RBACMeta

RBAC 元数据的完整快照，包括用户、角色、授权和权限组。适用于 BackupRBAC/RestoreRBAC.

```go
type RBACMeta struct {
    Users []*UserInfo
    Roles []*Role
    RoleGrants []*RoleGrants
    PrivilegeGroups []*PrivilegeGroup
}
```

**参数：**

- **Users** (*[]*UserInfo*)

    用户。每个 **UserInfo** 包含以下成员：

    - **Name** (*string*)

        用户名。

    - **Roles** (*[]string*)

        分配给用户的角色。

    - **Password** (*string*)

        用户的密码。

- **Roles** (*[]*[Role](./Authentication-Role)*)

    已分配角色的列表。

- **RoleGrants** (*[]*RoleGrants*)

    角色授权。每个 **RoleGrants** 包含以下成员：

    - **Object** (*string*)

        授权的对象类型，例如 `Collection`。

    - **ObjectName** (*string*)

        此授权所适用对象的名称。

    - **RoleName** (*string*)

        持有此授权的角色。

    - **GrantorName** (*string*)

        授权者的名称。

    - **PrivilegeName** (*string*)

        所授予的权限，例如 `Search` 或 `Insert`。

    - **DbName** (*string*)

        所授予对象的 Database。

- **PrivilegeGroups** (*[]*[PrivilegeGroup](./Authentication-PrivilegeGroup)*)

    权限组。

## 示例\{#example}

演示 RBACMeta 的用法。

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
