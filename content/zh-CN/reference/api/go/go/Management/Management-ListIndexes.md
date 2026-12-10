---
title: "ListIndexes() | Go"
slug: /go/go/Management-ListIndexes
sidebar_label: "ListIndexes()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会列出在指定 Collection 上构建的所有索引。 | Go"
type: docx
token: R53fdYWNAorBuUxdrF7cSuovnnf
sidebar_position: 16
keywords: 
  - 向量嵌入
  - 向量存储
  - 开源向量 Database
  - 向量索引
  - zilliz
  - zilliz cloud
  - 云
  - ListIndexes
  - gov230
displayed_sidebar: goSidebar

---

# ListIndexes()

此操作会列出在指定 Collection 上构建的所有索引。

```go
func (c *Client) ListIndexes(ctx context.Context, opt ListIndexOption, callOptions ...grpc.CallOption) ([]string, error)
```

## 请求语法\{#request-syntax}

```go
option := milvusclient.NewListIndexOption(collectionName).
    WithFieldName(fieldName)

result, err := client.ListIndexes(ctx, option)
```

**参数：**

- **collectionName** （*string*）

    目标 Collection 的名称。

**构建器方法：**

- `WithFieldName(fieldName string)`

    设置此操作的字段名称。

**返回类型：**

*[]string, error*

**返回：**

名称列表。如果操作失败，则返回错误。

**异常：**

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
	Address: milvusAddr,
})
if err != nil {
	// handle err
}

indexes, err := cli.ListIndexes(ctx, milvusclient.NewListIndexOption("my_collection").WithFieldName("my_vector"))
if err != nil {
	// handle err
}
fmt.Println(indexes)
```
