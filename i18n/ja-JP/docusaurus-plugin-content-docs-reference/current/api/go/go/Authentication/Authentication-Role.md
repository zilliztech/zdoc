---
title: "Role | Go"
slug: /go/go/Authentication-Role
sidebar_label: "Role"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "DescribeRole によって返される、付与された権限を持つロールを表します。 | Go"
type: docx
token: MUdZdTFeDoEtcwxBCOycaHyanr7
sidebar_position: 24
keywords: 
  - milvus
  - Zilliz
  - milvus ベクトルデータベース
  - milvus データベース
  - zilliz
  - Zilliz Cloud
  - クラウド
  - Role
  - gov230
displayed_sidebar: goSidebar

---

# Role

DescribeRole によって返される、付与された権限を持つロールを表します。

```go
type Role struct {
    RoleName string
    Privileges []GrantItem
}
```

**パラメーター:**

- **RoleName** (*string*)

    ロールの名前です。

- **Privileges** (*[]GrantItem*)

    付与された権限のリストです。各 **GrantItem** には以下のメンバーがあります。

    - **Object** (*string*)

        権限付与のオブジェクトタイプです。たとえば、`Collection` です。

    - **ObjectName** (*string*)

        権限付与の対象となるオブジェクトの名前です。

    - **RoleName** (*string*)

        この権限付与を保持するロールです。

    - **Grantor** (*string*)

        付与者の名前です。

    - **Privilege** (*string*)

        付与された権限です。たとえば、`Search` や `Insert` です。

    - **DbName** (*string*)

        付与されたオブジェクトのデータベースです。

## 例\{#example}

Role の使用例を示します。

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
