---
title: "CreatePrivilegeGroup() | Go"
slug: /go/go/Authentication-CreatePrivilegeGroup
sidebar_label: "CreatePrivilegeGroup()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会创建一个命名权限组，组内权限可以一起授予。 | Go"
type: docx
token: CUNxd572AoblwWxPx5SclwaOn5f
sidebar_position: 3
keywords: 
  - ANN 搜索
  - 什么是向量嵌入
  - 向量 Database 教程
  - 向量 Database 的工作原理
  - zilliz
  - zilliz cloud
  - 云
  - CreatePrivilegeGroup
  - gov230
displayed_sidebar: goSidebar

---

# CreatePrivilegeGroup()

此操作会创建一个命名权限组，组内权限可以一起授予。

```go
func (c *Client) CreatePrivilegeGroup(ctx context.Context, option CreatePrivilegeGroupOption, callOptions ...grpc.CallOption) error
```

## 请求语法\{#request-syntax}

```go
option := milvusclient.NewCreatePrivilegeGroupOption(groupName)

err := client.CreatePrivilegeGroup(ctx, option)
```

**参数：**

- **groupName** (*string*)

    权限组的名称。

**返回类型：**

*error*

**返回值：**

成功时返回 nil；如果出错，则返回描述具体问题的 error。

**错误处理：**

- **error**

    检查 `err != nil` 以获取失败详情。

## 示例\{#example}

```go
import (
	"context"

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

err = cli.CreatePrivilegeGroup(ctx, milvusclient.NewCreatePrivilegeGroupOption("my_priv_group"))
if err != nil {
	// handle error
}
```
