---
title: "Role | Go"
slug: /go/go/Authentication-Role
sidebar_label: "Role"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "Represents a role with its granted privileges, returned by DescribeRole. | Go"
type: docx
token: MUdZdTFeDoEtcwxBCOycaHyanr7
sidebar_position: 24
keywords: 
  - milvus
  - Zilliz
  - milvus vector database
  - milvus db
  - zilliz
  - zilliz cloud
  - cloud
  - Role
  - gov230
displayed_sidebar: goSidebar

---

# Role

Represents a role with its granted privileges, returned by DescribeRole.

```go
type Role struct {
    RoleName string
    Privileges []GrantItem
}
```

**PARAMETERS:**

- **RoleName** (*string*)

    The name of the role.

- **Privileges** (*[]GrantItem*)

    The list of granted privileges. Each **GrantItem** has the following members:

    - **Object** (*string*)

        The object type of the grant, such as `Collection`.

    - **ObjectName** (*string*)

        The name of the object the grant applies to.

    - **RoleName** (*string*)

        The role that holds this grant.

    - **Grantor** (*string*)

        The name of the grantor.

    - **Privilege** (*string*)

        The granted privilege, such as `Search` or `Insert`.

    - **DbName** (*string*)

        The database of the granted object.

## Example\{#example}

Demonstrates Role usage.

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