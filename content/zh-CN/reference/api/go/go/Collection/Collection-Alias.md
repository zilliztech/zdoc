---
title: "Alias | Go"
slug: /go/go/Collection-Alias
sidebar_label: "Alias"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "表示一个 Collection 别名及其关联的 Database 和 Collection 名称。 | Go"
type: docx
token: GwIxdz90jojeBNx965VcTJHnnFd
sidebar_position: 2
keywords: 
  - Chroma 向量 Database
  - NLP 搜索
  - LLM 幻觉
  - 多模态搜索
  - zilliz
  - zilliz cloud
  - 云
  - Alias
  - gov230
displayed_sidebar: goSidebar

---

# Alias

表示一个 Collection 别名及其关联的 Database 和 Collection 名称。

```go
type Alias struct {
    DbName string
    Alias string
    CollectionName string
}
```

**参数：**

- **DbName** （*string*）

    关联 Database 的名称。

- **Alias** （*string*）

    别名名称。

- **CollectionName** （*string*）

    关联 Collection 的名称。

## 示例\{#example}

演示 Alias 的用法。

```go
import (
	"context"
	"fmt"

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

alias, err := cli.DescribeAlias(ctx, milvusclient.NewDescribeAliasOption("bob"))
if err != nil {
	// handle error
}
fmt.Println(alias.Alias, alias.CollectionName)
```
