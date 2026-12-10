---
title: "AddCollectionStructField() | Go"
slug: /go/go/Collection-AddCollectionStructField
sidebar_label: "AddCollectionStructField()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会在客户端验证字段选项后，向现有 Collection 添加 struct-array 字段。 | Go"
type: docx
token: ZSsxdrxftoPHDhxu0u6c8j2Fntm
sidebar_position: 26
keywords: 
  - 上下文窗口
  - 自然语言搜索
  - 相似性搜索
  - 多模态 RAG
  - Zilliz
  - Zilliz Cloud
  - 云
  - AddCollectionStructField
  - gov230
displayed_sidebar: goSidebar

---

# AddCollectionStructField()

此操作会在客户端验证字段选项后，向现有 Collection 添加 struct-array 字段。

```go
func (c *Client) AddCollectionStructField(ctx context.Context, opt AddCollectionStructFieldOption, callOpts ...grpc.CallOption) error
```

## 请求语法\{#request-syntax}

```go
option := milvusclient.NewAddCollectionStructFieldOption(collectionName, field)

err := client.AddCollectionStructField(ctx, option)
```

**参数：**

- **option** (*AddCollectionStructFieldOption*)

    用于添加 struct-array 字段的选项。使用 `NewAddCollectionStructFieldOption` 构造。

**构建器方法：**

- `NewAddCollectionStructFieldOption(collectionName string, field *[entity.Field](Field.md))`

    创建用于添加 struct-array 字段的选项。该字段必须使用元素类型为 Struct 的 Array 数据类型，并包含 struct Schema。`collectionName` 用于指定 Collection，`field` 用于定义要添加的字段。

**返回类型：**

*error*

**返回：**

添加字段后返回 nil。当客户端验证或 RPC 失败时，返回错误。

**错误处理：**

- **error**

    验证、请求构建或 RPC 失败。请检查 `err != nil` 以了解失败详情。

## 示例\{#example}

```go
import (
	"context"

	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{Address: "YOUR_CLUSTER_ENDPOINT"})
if err != nil {
	// handle error
}
defer cli.Close(ctx)

structSchema := entity.NewStructSchema().
	WithField(entity.NewField().WithName("title").WithDataType(entity.FieldTypeVarChar).WithMaxLength(256))

field := entity.NewField().
	WithName("chunks").
	WithDataType(entity.FieldTypeArray).
	WithElementType(entity.FieldTypeStruct).
	WithStructSchema(structSchema)

err = cli.AddCollectionStructField(ctx, milvusclient.NewAddCollectionStructFieldOption("books", field))
if err != nil {
	// handle error
}
```
