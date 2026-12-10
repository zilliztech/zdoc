---
title: "ListSnapshots() | Go"
slug: /go/go/Snapshot-ListSnapshots
sidebar_label: "ListSnapshots()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会列出指定 Collection 的所有快照名称。 | Go"
type: docx
token: Bs3OdQ56zohZEbx9KaHcInM4nHh
sidebar_position: 7
keywords: 
  - 自然语言搜索
  - 相似度搜索
  - 多模态 RAG
  - LLM 幻觉
  - Zilliz
  - Zilliz Cloud
  - 云
  - ListSnapshots()
  - gov230
displayed_sidebar: goSidebar

---

# ListSnapshots()

此操作会列出指定 Collection 的所有快照名称。

```go
func (c *Client) ListSnapshots(ctx context.Context, opt ListSnapshotsOption, callOptions ...grpc.CallOption) ([]string, error)
```

## 请求语法\{#request-syntax}

```go
option := milvusclient.NewListSnapshotsOption(collectionName).
    WithDbName(dbName)

result, err := cli.ListSnapshots(ctx, option)
```

**参数：**

- **collectionName** （*string*）

    目标 Collection 的名称。

**构建器方法：**

- `WithCollectionName(collectionName string)`

    设置目标 Collection 的名称。

- `WithDbName(dbName string)`

    设置 Database 名称。如果未设置，则使用默认 Database。

**返回类型：**

*[]string, error*

**返回：**

快照名称列表。如果操作失败，则返回错误。

**错误处理：**

- **error**

    检查 err != nil 以获取失败详情。

## 示例\{#example}

```go
import (
	"log"
	"context"
	"fmt"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

milvusAddr := "YOUR_CLUSTER_ENDPOINT"

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: milvusAddr,
})
if err != nil {
	log.Fatal(err)
}

defer cli.Close(ctx)

option := milvusclient.NewListSnapshotsOption("my_collection")

snapshots, err := cli.ListSnapshots(ctx, option)
if err != nil {
	// handle error
}

fmt.Println(snapshots)
```
