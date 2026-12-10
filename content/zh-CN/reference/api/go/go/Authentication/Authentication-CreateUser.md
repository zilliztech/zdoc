---
title: "CreateUser() | Go"
slug: /go/go/Authentication-CreateUser
sidebar_label: "CreateUser()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会使用用户名和密码创建新用户。 | Go"
type: docx
token: OgksdyybIol0ZuxfGk5cptU6nQf
sidebar_position: 5
keywords: 
  - 开源向量 Database
  - 向量 Database 示例
  - RAG 向量 Database
  - 什么是向量 Database
  - zilliz
  - zilliz cloud
  - 云
  - CreateUser
  - gov230
displayed_sidebar: goSidebar

---

# CreateUser()

此操作会使用用户名和密码创建新用户。

```go
func (c *Client) CreateUser(ctx context.Context, opt CreateUserOption, callOpts ...grpc.CallOption) error
```

## 请求语法\{#request-syntax}

```go
option := milvusclient.NewCreateUserOption(userName, password)

err := client.CreateUser(ctx, option)
```

**参数：**

- **userName** （*string*）

    用户的名称。

- **password** （*string*）

    用户的密码。

**构建器方法：**

- `NewCreateUserOption(userName string, password string)`

    为指定的用户名和密码创建一个新的用户选项。

- `WithDescription(description string)`

    为用户设置描述。

**返回类型：**

*error*

**返回：**

成功时返回 nil；如果出错，则返回描述具体问题的错误。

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

err = cli.CreateUser(ctx, milvusclient.NewCreateUserOption("my_user", "P@ssw0rd"))
if err != nil {
	// handle error
}
```
