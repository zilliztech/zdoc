---
title: "HasPartition() | Go"
slug: /go/go/Partition-HasPartition
sidebar_label: "HasPartition()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会检查 Collection 中是否存在某个 Partition。 | Go"
type: docx
token: Qn1ddXN3ho1R9ixA2qRcr0JanJb
sidebar_position: 4
keywords: 
  - RAG 向量 Database
  - 什么是向量数据库
  - 向量数据库有哪些
  - 向量数据库对比
  - Zilliz
  - Zilliz Cloud
  - 云
  - HasPartition
  - gov230
displayed_sidebar: goSidebar

---

# HasPartition()

此操作会检查 Collection 中是否存在某个 Partition。

```go
func (c *Client) HasPartition(ctx context.Context, opt HasPartitionOption, callOptions ...grpc.CallOption) (has bool, err error)
```

## 请求语法\{#request-syntax}

```go
option := milvusclient.NewHasPartitionOption(collectionName, partitionName)

result, err := client.HasPartition(ctx, option)
```

**参数：**

- **collectionName** (*string*)

目标 Collection 的名称。

- **partitionName** (*string*)

要检查的 Partition 的名称。

**返回类型：**

*has bool, err error*

**返回：**

一个表示资源是否存在的布尔值。如果操作失败，则返回错误。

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

milvusAddr := "YOUR_CLUSTER_ENDPOINT"

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: milvusAddr,
})
if err != nil {
	// handle error
}

defer cli.Close(ctx)
result, err := cli.HasPartition(ctx, milvusclient.NewHasPartitionOption("quick_setup", "partitionA"))
if err != nil {
	// handle error
}

fmt.Println(result)
```
