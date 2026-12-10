---
title: "CreateRole() | Go"
slug: /go/go/Authentication-CreateRole
sidebar_label: "CreateRole()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会为访问控制创建一个新角色。 | Go"
type: docx
token: P8PRdHt2soM6rfxHbJacm4iWnYf
sidebar_position: 4
keywords: 
  - 信息检索
  - 降维
  - HNSW 算法
  - 向量相似性搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - CreateRole
  - gov230
displayed_sidebar: goSidebar

---

# CreateRole()

此操作会为访问控制创建一个新角色。

```go
func (c *Client) CreateRole(ctx context.Context, opt CreateRoleOption, callOpts ...grpc.CallOption) error
```

## 请求语法\{#request-syntax}

```go
option := milvusclient.NewCreateRoleOption(roleName)

err := client.CreateRole(ctx, option)
```

**参数：**

- **roleName**（*string*）

    角色名称。

**构建器方法：**

- `NewCreateRoleOption(roleName string)`

    为指定角色名称创建一个新的角色选项。

- `WithDescription(description string)`

    为角色设置描述。

**返回类型：**

*error*

**返回：**

成功时返回 nil，出错时返回描述问题原因的错误。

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

err = cli.CreateRole(ctx, milvusclient.NewCreateRoleOption("my_role"))
if err != nil {
	// handle error
}
```
