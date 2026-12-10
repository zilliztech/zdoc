---
title: "RevokeRole() | Go"
slug: /go/go/Authentication-RevokeRole
sidebar_label: "RevokeRole()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会撤销用户的角色。 | Go"
type: docx
token: OuG9dQJKJoMzmOxOoNNcdDRDnJd
sidebar_position: 23
keywords: 
  - Elastic 向量 Database
  - Pinecone 与 Milvus
  - Chroma 与 Milvus
  - Annoy 向量搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - RevokeRole
  - gov230
displayed_sidebar: goSidebar

---

# RevokeRole()

此操作会撤销用户的角色。

```go
func (c *Client) RevokeRole(ctx context.Context, opt RevokeRoleOption, callOpts ...grpc.CallOption) error
```

## 请求语法\{#request-syntax}

```go
option := milvusclient.NewRevokeRoleOption(userName, roleName)

err := client.RevokeRole(ctx, option)
```

**参数：**

- **userName** （*string*）

    用户的名称。

- **roleName** （*string*）

    角色的名称。

**返回类型：**

*error*

**返回值：**

成功时返回 nil，否则返回描述出错原因的错误。

**错误处理：**

- **error**

    请检查 `err != nil` 以获取失败详情。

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

err = cli.RevokeRole(ctx, milvusclient.NewRevokeRoleOption("my_user", "my_role"))
if err != nil {
	// handle error
}
```
