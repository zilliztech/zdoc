---
title: "TruncateCollection() | Go"
slug: /go/go/Collection-TruncateCollection
sidebar_label: "TruncateCollection()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会从 Collection 中删除所有数据，同时保留其 Schema。 | Go"
type: docx
token: CNcvdxPmgo6P3nx6t1tcW4R6nXf
sidebar_position: 25
keywords: 
  - 相似度搜索
  - 多模态 RAG
  - LLM 幻觉
  - 混合搜索
  - zilliz
  - Zilliz Cloud
  - 云
  - TruncateCollection
  - gov230
displayed_sidebar: goSidebar

---

# TruncateCollection()

此操作会从 Collection 中删除所有数据，同时保留其 Schema。

```go
func (c *Client) TruncateCollection(ctx context.Context, option TruncateCollectionOption, callOptions ...grpc.CallOption) error
```

## 请求语法\{#request-syntax}

```go
option := milvusclient.NewTruncateCollectionOption(collectionName)

err := client.TruncateCollection(ctx, option)
```

**参数：**

- **option** (*TruncateCollectionOption*)

    用于截断 Collection 的选项。请使用 `NewTruncateCollectionOption` 构造该选项。

**构建器方法：**

- `NewTruncateCollectionOption(name string)`

    创建用于截断 Collection 的选项。`name` 指定要截断的 Collection。

**返回类型：**

*error*

**返回：**

Collection 截断完成后返回 nil。如果操作失败，则返回错误。

**异常处理：**

- **error**

    请求构造或 RPC 失败。请检查 `err != nil` 以获取失败详情。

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

err = cli.TruncateCollection(ctx, milvusclient.NewTruncateCollectionOption("books"))
if err != nil {
	// handle error
}
```
