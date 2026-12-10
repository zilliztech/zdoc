---
title: "GrantPrivilege() | Go"
slug: /go/go/Authentication-GrantPrivilege
sidebar_label: "GrantPrivilege()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作使用 v1 API 为角色授予权限，并显式指定对象类型和对象名称。对于简化后的 v2 API，请使用 `GrantPrivilegeV2()`。 | Go"
type: docx
token: DgJjdMnqgoBVB5xd6cgcMl4VnCh
sidebar_position: 11
keywords: 
  - 稀疏向量
  - 向量维度
  - ANN 搜索
  - 什么是向量嵌入
  - Zilliz
  - Zilliz Cloud
  - 云
  - GrantPrivilege
  - gov230
displayed_sidebar: goSidebar

---

# GrantPrivilege()

此操作使用 v1 API 为角色授予权限，并显式指定对象类型和对象名称。对于简化后的 v2 API，请使用 `GrantPrivilegeV2()`。

```go
func (c *Client) GrantPrivilege(ctx context.Context, option GrantPrivilegeOption, callOptions ...grpc.CallOption) error
```

## 请求语法\{#request-syntax}

```go
option := milvusclient.NewGrantPrivilegeOption(roleName, objectType, privilegeName, objectName).
    WithDbName(dbName)

err := client.GrantPrivilege(ctx, option)
```

**参数：**

- **roleName**（*string*）

    角色的名称。

- **objectType**（*string*）

    权限所适用的对象类型（例如：Global、Collection）。

- **privilegeName**（*string*）

    权限的名称。

- **objectName**（*string*）

    权限所适用的对象名称。

**构建器方法：**

- `NewGrantPrivilegeOption(roleName, objectType, privilegeName, objectName string)`

    创建一个用于向角色授予权限的新选项。

- `WithDbName(dbName string)`

    指定用于该操作的 Database。

**返回类型：**

*error*

**返回：**

成功时返回 nil，发生错误时返回描述问题详情的错误。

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
	Address: milvusAddr,
})
if err != nil {
	// handle error
}

defer cli.Close(ctx)

err = cli.GrantPrivilege(ctx, milvusclient.NewGrantPrivilegeOption("my_role", "Collection", "Search", "quick_setup"))
if err != nil {
	// handle error
}
```
