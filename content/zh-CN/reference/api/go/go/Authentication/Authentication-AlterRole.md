---
title: "AlterRole() | Go"
slug: /go/go/Authentication-AlterRole
sidebar_label: "AlterRole()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会修改现有角色的描述。 | Go"
type: docx
token: HvS9dO1v7ofQuhx49Q3ceroCnmI
sidebar_position: 27
keywords: 
  - 自然语言处理
  - 神经网络
  - 深度学习
  - 知识库
  - zilliz
  - zilliz cloud
  - 云
  - AlterRole
  - gov230
displayed_sidebar: goSidebar

---

# AlterRole()

此操作会修改现有角色的描述。

```go
func (c *Client) AlterRole(ctx context.Context, opt AlterRoleOption, callOpts ...grpc.CallOption) error
```

## 请求语法\{#request-syntax}

```go
option := milvusclient.NewAlterRoleOption(roleName).
    WithDescription(description)

err := client.AlterRole(ctx, option)
```

**参数：**

- **option**（*AlterRoleOption*）

    用于更改角色的选项。使用 `NewAlterRoleOption` 构造。

**构建器方法：**

- `NewAlterRoleOption(roleName string)`

    创建用于更改角色的选项。`roleName` 指定要修改的角色。

- `WithDescription(description string)`

    设置角色的描述。

**返回类型：**

*error*

**返回：**

成功时返回 nil，否则返回说明出错原因的错误。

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

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{Address: "YOUR_CLUSTER_ENDPOINT"})
if err != nil {
	// handle error
}
defer cli.Close(ctx)

err = cli.AlterRole(ctx, milvusclient.NewAlterRoleOption("my_role").
	WithDescription("read only role"))
if err != nil {
	// handle error
}
```
