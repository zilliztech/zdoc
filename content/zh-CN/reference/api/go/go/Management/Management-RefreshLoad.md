---
title: "RefreshLoad() | Go"
slug: /go/go/Management-RefreshLoad
sidebar_label: "RefreshLoad()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会重新加载 Collection，以便将新插入的数据包含在搜索结果中。 | Go"
type: docx
token: Ava5d8VRjo9lM2x0fJccDqi5nHd
sidebar_position: 22
keywords: 
  - Zilliz Database
  - 非结构化数据
  - 向量 Database
  - IVF
  - Zilliz
  - Zilliz Cloud
  - 云
  - RefreshLoad
  - gov230
displayed_sidebar: goSidebar

---

# RefreshLoad()

此操作会重新加载 Collection，以便将新插入的数据包含在搜索结果中。

```go
func (c *Client) RefreshLoad(ctx context.Context, option RefreshLoadOption, callOptions ...grpc.CallOption) (LoadTask, error)
```

## 请求语法\{#request-syntax}

```go
option := milvusclient.NewRefreshLoadOption(collectionName)

result, err := client.RefreshLoad(ctx, option)
```

**参数：**

- **collectionName** （*string*）

    目标 Collection 的名称。

**返回类型：**

*LoadTask, error*

**返回：**

由 LoadCollection/LoadPartitions. 返回的异步任务。调用 Await() 以阻塞，直到加载完成。

```go
type LoadTask struct {
    // contains unexported task state
}
```

**方法：**

- `Await(ctx context.Context) error`

    阻塞，直到异步操作完成或上下文被取消。如果操作失败，则返回错误。

**错误处理：**

- **error**

    检查 `err != nil` 以了解失败详情。

## 示例\{#example}

```go
import (
	"context"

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

loadTask, err := cli.RefreshLoad(ctx, milvusclient.NewRefreshLoadOption(collectionName))
if err != nil {
	// handle err
}
err = loadTask.Await(ctx)
if err != nil {
	// handler err
}
```
