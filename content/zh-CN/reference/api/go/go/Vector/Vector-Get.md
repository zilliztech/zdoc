---
title: "Get() | Go"
slug: /go/go/Vector-Get
sidebar_label: "Get()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作根据主键值检索 Entity。 | Go"
type: docx
token: PUZvdUzxzomdrFxCMlSc4UUqnGg
sidebar_position: 9
keywords: 
  - 问答系统
  - LLM 作为评判者
  - 混合向量搜索
  - 视频去重
  - Zilliz
  - Zilliz Cloud
  - 云
  - Get
  - gov230
displayed_sidebar: goSidebar

---

# Get()

此操作根据主键值检索 Entity。

```go
func (c *Client) Get(ctx context.Context, option QueryOption, callOptions ...grpc.CallOption) (ResultSet, error)
```

## 请求语法\{#request-syntax}

```go
option := milvusclient.NewQueryOption(collectionName).
    WithFilter(expr).
    WithTemplateParam(key, val).
    WithOffset(offset).
    WithLimit(limit).
    WithOutputFields(fieldNames).
    WithConsistencyLevel(consistencyLevel).
    WithPartitions(partitionNames).
    WithIDs(ids)

result, err := client.Get(ctx, option)
```

**参数：**

- **collectionName**（*string*）

    目标 Collection 的名称。

**构建器方法：**

- `WithFilter(expr string)`

    应用布尔过滤表达式以缩小结果范围。

- `WithTemplateParam(key string, val any)`

    设置用于表达式求值的模板参数。

- `WithOffset(offset int)`

    设置返回匹配项之前要跳过的结果数量。

- `WithLimit(limit int)`

    设置要返回的最大结果数量。

- `WithOutputFields(fieldNames ...string)`

    指定返回结果中要包含的字段。

- `WithConsistencyLevel(consistencyLevel [entity.ConsistencyLevel](../Collection/ConsistencyLevel.md))`

    设置此操作的一致性级别（Strong、Bounded、Session 或 Eventually）。

- `WithPartitions(partitionNames ...string)`

    将此操作限制为指定的 Partition。

- `WithNamespace(namespace string)`

    将查询范围限定为某个 Collection 命名空间。

- `WithOrderByFields(fields ...string)`

    按给定的标量字段对查询结果排序。每个规格为 `fieldName` 或 `fieldName:asc` / `fieldName:desc`（默认为 asc）。设置 order-by 字段时，服务器要求显式设置 limit。

- `WithIDs(ids column.Column)`

    设置此操作的 ID。

**返回类型：**

*[ResultSet](./Vector-ResultSet), error*

**返回：**

搜索或查询结果中包含带有分数和字段的匹配 Entity。如果操作失败，则返回错误。

**错误处理：**

- **error**

    检查 `err != nil` 以获取失败详情。

## 示例\{#example}

```go
import (
	"context"
	"fmt"
	"log"

	"github.com/milvus-io/milvus/client/v3/column"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

milvusAddr := "YOUR_CLUSTER_ENDPOINT"

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: milvusAddr,
})
if err != nil {
	log.Fatal("failed to connect to milvus server: ", err.Error())
}

defer cli.Close(ctx)

rs, err := cli.Get(ctx, milvusclient.NewQueryOption("quick_setup").
	WithIDs(column.NewColumnInt64("id", []int64{1, 2, 3})))
if err != nil {
	// handle error
}

fmt.Println(rs.GetColumn("id"))
```
