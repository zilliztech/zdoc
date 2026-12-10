---
title: "DescribeAlias() | Go"
slug: /go/go/Collection-DescribeAlias
sidebar_label: "DescribeAlias()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作返回别名的详细信息，包括该别名指向的 Collection。 | Go"
type: docx
token: VTjPdvA5XopoUCxDDOLcjpkpnXd
sidebar_position: 10
keywords: 
  - Zilliz 向量 Database
  - Zilliz Database
  - 非结构化数据
  - 向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - DescribeAlias
  - gov230
displayed_sidebar: goSidebar

---

# DescribeAlias()

此操作返回别名的详细信息，包括该别名指向的 Collection。

```go
func (c *Client) DescribeAlias(ctx context.Context, option DescribeAliasOption, callOptions ...grpc.CallOption) (*entity.Alias, error)
```

## 请求语法\{#request-syntax}

```go
option := milvusclient.NewDescribeAliasOption(alias)

result, err := client.DescribeAlias(ctx, option)
```

**参数：**

- **option**（*DescribeAliasOption*）

    用于描述别名的选项。使用 `NewDescribeAliasOption` 构造。

**构建器方法：**

- `NewDescribeAliasOption(alias string)`

    创建用于描述别名的选项。`alias` 指定别名名称。

**返回类型：**

*\*[Entity.Alias](./Collection-Alias), error*

**返回：**

别名描述，包括别名名称、目标 Collection 和 Database 名称。如果操作失败，则返回错误。

**错误处理：**

- **error**

    检查 `err != nil` 以获取失败详情。

## 示例\{#example}

```go
import (
	"context"
	"log"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{Address: "YOUR_CLUSTER_ENDPOINT"})
if err != nil {
	// handle error
}
defer cli.Close(ctx)

alias, err := cli.DescribeAlias(ctx, milvusclient.NewDescribeAliasOption("books_alias"))
if err != nil {
	// handle error
}
log.Println(alias)
```
