---
title: "AddCollectionField() | Go"
slug: /go/go/Collection-AddCollectionField
sidebar_label: "AddCollectionField()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作通过在服务器上更改 Collection 的 Schema，向现有 Collection 添加一个可空字段，然后清除客户端中该 Collection 的 Collection 缓存。 | Go"
type: docx
token: NmAwdxspJop8U0xi2DPcNYpmnBe
sidebar_position: 1
keywords: 
  - AI 聊天机器人
  - 余弦距离
  - 什么是向量 Database
  - 向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - AddCollectionField()
  - gov230
displayed_sidebar: goSidebar

---

# AddCollectionField()

在客户端验证字段选项后，向现有 Collection 添加一个可空字段。

```go
func (c *Client) AddCollectionField(ctx context.Context, opt AddCollectionFieldOption, callOpts ...grpc.CallOption) error
```

**参数：**

- **collectionName** （*string*）

    **[必需]**

    要添加该字段的 Collection 名称。

- **field** （*[Entity.Field](./Collection-Field)*）

    **[必需]**

    要添加的字段定义。向量字段必须可为空。

**返回类型：**

*error*

**返回：**

添加字段后返回 nil。当客户端验证或 RPC 失败时，返回错误。

**错误处理：**

- **error**

    验证、请求构造或 RPC 失败。请检查返回的错误以了解失败详情。

## 示例\{#example}

演示 AddCollectionField() 的用法。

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

field := entity.NewField().
	WithName("new_field").
	WithDataType(entity.FieldTypeInt64).
	WithNullable(true)

err = cli.AddCollectionField(ctx, milvusclient.NewAddCollectionFieldOption("books", field))
if err != nil {
	// handle error
}
```
