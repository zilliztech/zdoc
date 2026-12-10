---
title: "DropAlias() | Go"
slug: /go/go/Collection-DropAlias
sidebar_label: "DropAlias()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会删除 Collection 别名。 | Go"
type: docx
token: Y0S5dzY9coF6EDxHhBkcBKXhnJh
sidebar_position: 12
keywords: 
  - ANNS
  - 向量搜索
  - kNN 算法
  - HNSW
  - Zilliz
  - Zilliz Cloud
  - 云
  - DropAlias
  - gov230
displayed_sidebar: goSidebar

---

# DropAlias()

此操作会删除 Collection 别名。

```go
func (c *Client) DropAlias(ctx context.Context, option DropAliasOption, callOptions ...grpc.CallOption) error
```

## 请求语法\{#request-syntax}

```go
option := milvusclient.NewDropAliasOption(alias)

err := client.DropAlias(ctx, option)
```

**参数：**

- **[alias](./Collection-Alias)**（*string*）

    要分配的别名名称。

**返回类型：**

*error*

**返回：**

成功时返回 nil，否则返回描述出错原因的错误。

**错误处理：**

- **error**

    检查 `err != nil` 以获取失败详细信息。

## 示例\{#example}

```go
import (
	"context"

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

err = cli.DropAlias(ctx, milvusclient.NewDropAliasOption("alice"))
if err != nil {
	// handle error
}
```
