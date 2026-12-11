---
title: "Role | Go"
slug: /go/go/Authentication-Role
sidebar_label: "Role"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "表示由 DescribeRole 返回的角色及其已授予的权限。 | Go"
type: docx
token: MUdZdTFeDoEtcwxBCOycaHyanr7
sidebar_position: 24
keywords: 
  - Milvus
  - Zilliz
  - Milvus 向量 Database
  - Milvus Database
  - zilliz
  - Zilliz Cloud
  - 云
  - 角色
  - gov230
displayed_sidebar: goSidebar

---

# Role

表示由 DescribeRole 返回的角色及其已授予的权限。

```go
type Role struct {
    RoleName string
    Privileges []GrantItem
}
```

**参数：**

- **RoleName**（*string*）

    角色名称。

- **Privileges**（*[]GrantItem*）

    已授予权限的列表。每个 **GrantItem** 包含以下成员：

    - **Object**（*string*）

        授权的对象类型，例如 `Collection`。

    - **ObjectName**（*string*）

        授权所适用对象的名称。

    - **RoleName**（*string*）

        持有此授权的角色。

    - **Grantor**（*string*）

        授权者的名称。

    - **Privilege**（*string*）

        已授予的权限，例如 `Search` 或 `Insert`。

    - **DbName**（*string*）

        已授予对象所属的 Database。

## 示例\{#example}

演示 Role 的用法。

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

role, err := cli.DescribeRole(ctx, milvusclient.NewDescribeRoleOption("my_role"))
if err != nil {
	// handle error
}
fmt.Println(role.RoleName, role.Privileges)
```
