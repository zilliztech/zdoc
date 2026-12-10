---
title: "PrivilegeGroup | Go"
slug: /go/go/Authentication-PrivilegeGroup
sidebar_label: "PrivilegeGroup"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "Represents a named group of privileges that can be granted together. | Go"
type: docx
token: IPv6dB9pdoGXeRxdoL4c70pWnmg
sidebar_position: 17
keywords: 
  - What is unstructured data
  - Vector embeddings
  - Vector store
  - open source vector database
  - zilliz
  - zilliz cloud
  - cloud
  - PrivilegeGroup
  - gov230
displayed_sidebar: goSidebar

---

# PrivilegeGroup

Represents a named group of privileges that can be granted together.

```go
type PrivilegeGroup struct {
    GroupName string
    Privileges []string
}
```

**PARAMETERS:**

- **GroupName** (*string*)

    The name of the privilege group.

- **Privileges** (*[]string*)

    The list of granted privileges.

## Example\{#example}

Demonstrates PrivilegeGroup usage.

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

groups, err := cli.ListPrivilegeGroups(ctx, milvusclient.NewListPrivilegeGroupsOption())
if err != nil {
	// handle error
}
for _, group := range groups {
	fmt.Println(group.GroupName, group.Privileges)
}
```