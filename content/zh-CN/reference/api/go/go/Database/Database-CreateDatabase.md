---
title: "CreateDatabase() | Go"
slug: /go/go/Database-CreateDatabase
sidebar_label: "CreateDatabase()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会创建一个具有指定名称和可选属性的新 Database。 | Go"
type: docx
token: KgMSdCS28oPhbWx38NLcrXKanCd
sidebar_position: 2
keywords: 
  - 分层可导航小世界
  - 稠密嵌入
  - Faiss 向量 Database
  - Chroma 向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - CreateDatabase
  - gov230
displayed_sidebar: goSidebar

---

# CreateDatabase()

此操作会创建一个具有指定名称和可选属性的新 Database。

```go
func (c *Client) CreateDatabase(ctx context.Context, option CreateDatabaseOption, callOptions ...grpc.CallOption) error
```

## 请求语法\{#request-syntax}

```go
option := milvusclient.NewCreateDatabaseOption(dbName).
    WithProperty(key, value)

err := client.CreateDatabase(ctx, option)
```

**参数：**

- **option** (*CreateDatabaseOption*)

    用于创建 Database 的选项。使用 `NewCreateDatabaseOption` 构造。

**构建器方法：**

- `NewCreateDatabaseOption(dbName string)`

    创建用于创建 Database 的选项。`dbName` 指定要创建的 Database 名称。

- `WithProperty(key string, value any)`

    将值转换为其字符串表示形式后，设置 Database 属性键值对。

**返回类型：**

*error*

**返回：**

Database 创建完成后返回 nil。如果操作失败，则返回错误。

**异常：**

- **error**

    请求构建失败或 RPC 失败。检查 `err != nil` 以获取失败详情。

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

err = cli.CreateDatabase(ctx, milvusclient.NewCreateDatabaseOption("test_db").
	WithProperty("database.replica.number", "3"))
if err != nil {
	// handle error
}
```
