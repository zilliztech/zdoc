---
title: "Index | Go"
slug: /go/go/Index-Index
sidebar_label: "Index"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "索引配置的接口。使用 NewAutoIndex() 或 NewHNSWIndex() 等构造函数创建实例。 | Go"
type: docx
token: ERQodkjAzotUQ3xKvA8c6jmLn3e
sidebar_position: 1
keywords: 
  - 什么是向量嵌入
  - 向量 Database 教程
  - 向量 Database 如何工作
  - 向量 Database 对比
  - Zilliz
  - Zilliz Cloud
  - 云
  - 索引
  - gov230
displayed_sidebar: goSidebar

---

# Index

索引配置的接口。使用 NewAutoIndex() 或 NewHNSWIndex() 等构造函数创建实例。

```go
type Index interface {
    Name() string
    IndexType() IndexType
    Params() map[string]string
}
```

**方法：**

- `Name() string`

    返回索引的名称。

- `IndexType() [IndexType](../IndexType.md)`

    返回索引算法类型。

- `Params() map[string]string`

    以键值映射的形式返回索引参数。

## 示例\{#example}

演示 Index 的用法。

```go
import (
	"context"

	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: "YOUR_CLUSTER_ENDPOINT",
})
if err != nil {
	// handle error
}
defer cli.Close(ctx)

idx := index.NewHNSWIndex(entity.COSINE, 32, 128)

task, err := cli.CreateIndex(ctx, milvusclient.NewCreateIndexOption("my_collection", "vector", idx))
if err != nil {
	// handle error
}
err = task.Await(ctx)
if err != nil {
	// handle error
}
```
