---
title: "GetLoadState() | Go"
slug: /go/go/Management-GetLoadState
sidebar_label: "GetLoadState()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作返回一个 Collection 或 Partition 的当前加载状态和进度。 | Go"
type: docx
token: GnxodY26PoUgOIxa5ihc2e0MnK0
sidebar_position: 12
keywords: 
  - Pinecone 向量 Database
  - 音频搜索
  - 什么是语义搜索
  - 嵌入模型
  - Zilliz
  - Zilliz Cloud
  - 云
  - GetLoadState
  - gov230
displayed_sidebar: goSidebar

---

# GetLoadState()

此操作返回一个 Collection 或 Partition 的当前加载状态和进度。

```go
func (c *Client) GetLoadState(ctx context.Context, option GetLoadStateOption, callOptions ...grpc.CallOption) (entity.LoadState, error)
```

## 请求语法\{#request-syntax}

```go
option := milvusclient.NewGetLoadStateOption(collectionName, partitionNames)

result, err := client.GetLoadState(ctx, option)
```

**参数：**

- **collectionName**（*string*）

    目标 Collection 的名称。

- **partitionNames**（*...string*）

    Partition 的名称。

**返回类型：**

*[Entity.LoadState](./Management-LoadState), error*

**返回：**

Collection 或 Partition 的当前加载状态。如果操作失败，则返回错误。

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

collectionName := `customized_setup_1`

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: milvusAddr,
})
if err != nil {
	// handle err
}

loadState, err := cli.GetLoadState(ctx, milvusclient.NewGetLoadStateOption(collectionName))
if err != nil {
	// handle err
}
fmt.Println(loadState)
```
