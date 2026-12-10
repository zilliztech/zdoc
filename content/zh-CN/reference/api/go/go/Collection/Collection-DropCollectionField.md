---
title: "DropCollectionField() | Go"
slug: /go/go/Collection-DropCollectionField
sidebar_label: "DropCollectionField()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作可按字段名称或字段 ID 从现有 Collection 中移除字段。 | Go"
type: docx
token: Cx0Mdu2qio3sZpxtxlDcwPpNnEf
sidebar_position: 28
keywords: 
  - 深度学习
  - 知识库
  - 自然语言处理
  - AI 聊天机器人
  - Zilliz
  - Zilliz Cloud
  - 云
  - DropCollectionField
  - gov230
displayed_sidebar: goSidebar

---

# DropCollectionField()

此操作可按字段名称或字段 ID 从现有 Collection 中移除字段。

```go
func (c *Client) DropCollectionField(ctx context.Context, opt DropCollectionFieldOption, callOpts ...grpc.CallOption) error
```

## 请求语法\{#request-syntax}

```go
option := milvusclient.NewDropCollectionFieldOption(collectionName, fieldName)

err := client.DropCollectionField(ctx, option)
```

**参数：**

- **option** （*DropCollectionFieldOption*）

    用于删除 Collection 字段的选项。可使用 `NewDropCollectionFieldOption` 或 `NewDropCollectionFieldByIDOption` 构建。

**构建器方法：**

- `NewDropCollectionFieldOption(collectionName string, fieldName string)`

    创建用于按名称删除字段的选项。

- `NewDropCollectionFieldByIDOption(collectionName string, fieldID int64)`

    创建用于按字段 ID 删除字段的选项。字段 ID 必须大于 0。

**返回类型：**

*error*

**返回：**

删除字段后返回 nil。当客户端验证或 RPC 失败时，返回错误。

**错误处理：**

- **error**

    验证、请求构建或 RPC 失败。请检查 `err != nil` 以获取失败详情。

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

err = cli.DropCollectionField(ctx, milvusclient.NewDropCollectionFieldOption("books", "old_field"))
if err != nil {
	// handle error
}
```
