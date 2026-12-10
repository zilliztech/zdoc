---
title: "DescribeUser() | Go"
slug: /go/go/Authentication-DescribeUser
sidebar_label: "DescribeUser()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会返回用户的详细信息，包括分配给该用户的角色。 | Go"
type: docx
token: PQHKdFLGXohyD3xIjALcEDa7n6g
sidebar_position: 7
keywords: 
  - milvus lite
  - milvus benchmark
  - managed milvus
  - Serverless 向量 Database
  - zilliz
  - Zilliz Cloud
  - 云
  - DescribeUser
  - gov230
displayed_sidebar: goSidebar

---

# DescribeUser()

此操作会返回用户的详细信息，包括分配给该用户的角色。

```go
func (c *Client) DescribeUser(ctx context.Context, opt DescribeUserOption, callOpts ...grpc.CallOption) (*entity.User, error)
```

## 请求语法\{#request-syntax}

```go
option := milvusclient.NewDescribeUserOption(userName)

result, err := client.DescribeUser(ctx, option)
```

**参数：**

- **userName**（*string*）

    用户名。

**返回类型：**

*Entity.User, error*

**返回：**

返回用户的描述，包括分配给该用户的角色。如果操作失败，则返回错误。

```go
type User struct {
    UserName string
    Roles []string
}
```

**参数：**

- **UserName**（*string*）

    用户名。

- **Roles**（*[]string*）

    分配给该用户的角色列表。

**错误处理：**

- **error**

    检查 `err != nil` 以获取失败详情。

## 示例\{#example}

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

user, err := cli.DescribeUser(ctx, milvusclient.NewDescribeUserOption("my_user"))
if err != nil {
	// handle error
}
fmt.Println(user)
```
