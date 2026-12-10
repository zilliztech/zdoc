---
title: "RBACMeta | Go"
slug: /go/go/Authentication-RBACMeta
sidebar_label: "RBACMeta"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "A full snapshot of RBAC metadata including users, roles, grants, and privilege groups. Used with BackupRBAC/RestoreRBAC. | Go"
type: docx
token: QiqfdWnrkorbVuxiuUUcx6rznSb
sidebar_position: 18
keywords: 
  - what are vector databases
  - vector databases comparison
  - Faiss
  - Video search
  - zilliz
  - zilliz cloud
  - cloud
  - RBACMeta
  - gov230
displayed_sidebar: goSidebar

---

# RBACMeta

A full snapshot of RBAC metadata including users, roles, grants, and privilege groups. Used with BackupRBAC/RestoreRBAC.

```go
type RBACMeta struct {
    Users []*UserInfo
    Roles []*Role
    RoleGrants []*RoleGrants
    PrivilegeGroups []*PrivilegeGroup
}
```

**PARAMETERS:**

- **Users** (*[]*UserInfo*)

    The users. Each **UserInfo** has the following members:

    - **Name** (*string*)

        The user name.

    - **Roles** (*[]string*)

        The roles assigned to the user.

    - **Password** (*string*)

        The password of the user.

- **Roles** (*[]*[Role](./Authentication-Role)*)

    The list of assigned roles.

- **RoleGrants** (*[]*RoleGrants*)

    The role grants. Each **RoleGrants** has the following members:

    - **Object** (*string*)

        The object type of the grant, such as `Collection`.

    - **ObjectName** (*string*)

        The name of the object the grant applies to.

    - **RoleName** (*string*)

        The role that holds this grant.

    - **GrantorName** (*string*)

        The name of the grantor.

    - **PrivilegeName** (*string*)

        The granted privilege, such as `Search` or `Insert`.

    - **DbName** (*string*)

        The database of the granted object.

- **PrivilegeGroups** (*[]*[PrivilegeGroup](./Authentication-PrivilegeGroup)*)

    The privilege groups.

## Example\{#example}

Demonstrates RBACMeta usage.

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