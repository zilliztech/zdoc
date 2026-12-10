---
title: "Flush() | Go"
slug: /go/go/Management-Flush
sidebar_label: "Flush()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会将所有已插入数据刷新到持久化存储，以确保数据持久性。 | Go"
type: docx
token: JhQ6djjqiocqgYxLmQOcdgQqnJb
sidebar_position: 9
keywords: 
  - NLP 搜索
  - LLM 幻觉
  - 多模态搜索
  - 向量搜索算法
  - Zilliz
  - Zilliz Cloud
  - 云
  - Flush
  - gov230
displayed_sidebar: goSidebar

---

# Flush()

此操作会将所有已插入数据刷新到持久化存储，以确保数据持久性。

```go
func (c *Client) Flush(ctx context.Context, option FlushOption, callOptions ...grpc.CallOption) (*FlushTask, error)
```

## 请求语法\{#request-syntax}

```go
option := milvusclient.NewFlushOption(collName)

result, err := client.Flush(ctx, option)
```

**参数：**

- **collName** （*string*）

    Collection 的名称。

**返回类型：**

*FlushTask, error*

**返回：**

Flush 返回的异步任务。调用 Await() 以阻塞，直到刷新完成。

```go
type FlushTask struct {
    // contains unexported task state
}
```

**方法：**

- `Await(ctx context.Context) error`

    阻塞，直到异步操作完成或上下文被取消。如果操作失败，则返回错误。

- `GetFlushStats() segIDs []int64, flushSegIDs []int64, flushTs uint64, channelCheckpoints map[string]*msgpb.MsgPosition`

    返回刷新统计信息，包括 Segment ID 和刷新时间戳。

**错误处理：**

- **error**

    检查 `err != nil` 以获取失败详情。

## 示例\{#example}

```go
import (
	"context"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: milvusAddr,
})
if err != nil {
	// handle err
}

collectionName := `customized_setup_1`

task, err := cli.Flush(ctx, milvusclient.NewFlushOption(collectionName))
if err != nil {
	// handle err
}

err = task.Await(ctx)
if err != nil {
	// handle err
}
```
