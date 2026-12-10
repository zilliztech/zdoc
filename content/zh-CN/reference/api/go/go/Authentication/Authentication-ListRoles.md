---
title: "ListRoles() | Go"
slug: /go/go/Authentication-ListRoles
sidebar_label: "ListRoles()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会返回所有角色的名称。 | Go"
type: docx
token: AwuYdyq81ob9TKx3BEPcww6fnxb
sidebar_position: 15
keywords: 
  - 什么是 Milvus
  - Milvus Database
  - Milvus Lite
  - Milvus 基准测试
  - Zilliz
  - Zilliz Cloud
  - 云
  - ListRoles
  - gov230
displayed_sidebar: goSidebar

---

# ListRoles()

此操作会返回所有角色的名称。

```go
func (c *Client) ListRoles(ctx context.Context, opt ListRoleOption, callOpts ...grpc.CallOption) ([]string, error)
```

## 请求语法\{#request-syntax}

```go
option := milvusclient.NewListRoleOption()

result, err := client.ListRoles(ctx, option)
```

**参数：**

- **option**（*ListRoleOption*）

    用于列出角色的选项。使用 `NewListRoleOption` 构造。

**构建器方法：**

- `NewListRoleOption()`

    创建用于列出所有角色的选项。

**返回类型：**

*[]string, error*

**返回：**

角色名称列表。如果操作失败，则返回错误。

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

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{Address: "YOUR_CLUSTER_ENDPOINT"})
if err != nil {
	// handle error
}
defer cli.Close(ctx)

roles, err := cli.ListRoles(ctx, milvusclient.NewListRoleOption())
if err != nil {
	// handle error
}
fmt.Println(roles)
```
