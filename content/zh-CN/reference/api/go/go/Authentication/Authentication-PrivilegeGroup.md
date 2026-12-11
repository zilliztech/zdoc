---
title: "PrivilegeGroup | Go"
slug: /go/go/Authentication-PrivilegeGroup
sidebar_label: "PrivilegeGroup"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "表示一个可一起授予的具名权限组。 | Go"
type: docx
token: IPv6dB9pdoGXeRxdoL4c70pWnmg
sidebar_position: 17
keywords: 
  - 什么是非结构化数据
  - 向量嵌入
  - 向量存储
  - 开源向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - PrivilegeGroup
  - gov230
displayed_sidebar: goSidebar

---

# PrivilegeGroup

表示一个可一起授予的具名权限组。

```go
type PrivilegeGroup struct {
    GroupName string
    Privileges []string
}
```

**参数：**

- **GroupName**（*string*）

    权限组的名称。

- **Privileges**（*[]string*）

    已授予权限的列表。

## 示例\{#example}

演示 PrivilegeGroup 的用法。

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
