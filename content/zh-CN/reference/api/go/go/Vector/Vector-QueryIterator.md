---
title: "QueryIterator() | Go"
slug: /go/go/Vector-QueryIterator
sidebar_label: "QueryIterator()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会创建查询迭代器，以分批方式从 Collection 中检索匹配的 Entity。对于不应一次性加载到内存中的大型结果集，请使用此操作。 | Go"
type: docx
token: AGM3dTL6Vorr6XxS3IjcBAbBnVg
sidebar_position: 14
keywords: 
  - 降维
  - HNSW 算法
  - 向量相似度搜索
  - 近似最近邻搜索
  - Zilliz
  - Zilliz Cloud
  - 云端
  - QueryIterator
  - gov230
displayed_sidebar: goSidebar

---

# QueryIterator()

此操作会创建查询迭代器，以分批方式从 Collection 中检索匹配的 Entity。对于不应一次性加载到内存中的大型结果集，请使用此操作。

```go
func (c *Client) QueryIterator(ctx context.Context, option QueryIteratorOption, callOptions ...grpc.CallOption) (QueryIterator, error)
```

## 请求语法\{#request-syntax}

```go
client.QueryIterator(ctx, milvusclient.NewQueryIteratorOption(collectionName).
    WithBatchSize(batchSize).
    WithPartitions(partitionNames...).
    WithFilter(expr).
    WithOutputFields(fieldNames...).
    WithConsistencyLevel(consistencyLevel).
    WithIteratorLimit(limit),
)
```

**构建器方法：**

- `NewQueryIteratorOption(collectionName string)`

    **[必需]**

    为指定的 Collection 创建新的查询迭代器选项。

- `WithBatchSize(batchSize int)`

    每个迭代批次返回的 Entity 数量。该值默认为 `1000`。

- `WithPartitions(partitionNames ...string)`

    要查询的 Partition。如果未指定，则查询所有 Partition。

- `WithNamespace(namespace string)`

    将查询迭代器的作用域限定为 Collection 命名空间。

- `WithFilter(expr string)`

    用于筛选 Entity 的布尔表达式。仅返回与表达式匹配的 Entity。

- `WithOutputFields(fieldNames ...string)`

    返回的 Entity 中要包含的字段。如果未指定，则仅返回主键字段。

- `WithConsistencyLevel(consistencyLevel [entity.ConsistencyLevel](../Collection/ConsistencyLevel.md))`

    查询的一致性级别。该值默认为 `Bounded`。

- `WithIteratorLimit(limit int64)`

    要迭代的 Entity 总数量上限。负值表示不限制。该值默认为 `Unlimited`（-1）。

**返回类型：**

*QueryIterator, error*

**返回：**

QueryIterator 接口提供对查询结果的分页访问。重复调用 `Next()`，直到返回 `io.EOF`。

**错误处理：**

- **error**

    指定的 Collection 不存在、参数无效，或服务器无法访问。

## 示例\{#example}

```go
import (
    "context"
    "fmt"
    "io"

    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx := context.Background()

iter, err := client.QueryIterator(ctx,
    milvusclient.NewQueryIteratorOption("my_collection").
        WithBatchSize(500).
        WithFilter("age > 18").
        WithOutputFields("name", "age"),
)
if err != nil {
    log.Fatal(err)
}

for {
    rs, err := iter.Next(ctx)
    if err == io.EOF {
        break
    }
    if err != nil {
        log.Fatal(err)
    }
    fmt.Printf("Got %d results\n", rs.Len())
}
```

## QueryIterator\{#queryiterator}

由 `QueryIterator()` 方法返回的 QueryIterator 接口。该接口只有一个方法：

- `Next(ctx context.Context)`

    以 [ResultSet](./Vector-ResultSet) 形式返回下一批查询结果。当所有结果均被使用完后，将返回 `io.EOF` 作为错误。
