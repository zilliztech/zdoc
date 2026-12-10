---
title: "RestoreSnapshot() | Go"
slug: /go/go/Snapshot-RestoreSnapshot
sidebar_label: "RestoreSnapshot()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会将快照恢复到目标 Collection。恢复过程以异步方式运行——使用 `GetRestoreSnapshotState()` 监控进度。 | Go"
type: docx
token: DrQidTj6koNKBkxHi4NcAxBfnDd
sidebar_position: 10
keywords: 
  - AI Agent
  - 语义搜索
  - 异常检测
  - sentence transformers
  - zilliz
  - zilliz cloud
  - 云
  - RestoreSnapshot()
  - gov230
displayed_sidebar: goSidebar

---

# RestoreSnapshot()

此操作会将快照恢复到目标 Collection。恢复过程以异步方式运行——使用 `GetRestoreSnapshotState()` 监控进度。

```go
func (c *Client) RestoreSnapshot(ctx context.Context, opt RestoreSnapshotOption, callOptions ...grpc.CallOption) (int64, error)
```

## 请求语法\{#request-syntax}

```go
option := client.NewRestoreSnapshotOption(snapshotName, collectionName, targetCollectionName).
    WithDbName(dbName string).
    WithTargetDbName(targetDbName string)

jobID, err := client.RestoreSnapshot(option)
```

**参数：**

- **snapshotName** （*string*） -

    要恢复的快照的名称。

- **collectionName** （*string*） -

    该快照取自的源 Collection 的名称。

- **targetCollectionName** （*string*） -

    恢复后的 Collection 的名称。此名称必须与源 Collection 的名称不同。

**构建器方法：**

- `WithDbName(dbName string)`

    设置源 Database 的名称。如果未设置，则使用默认 Database。

- `WithTargetDbName(targetDbName string)`

    设置恢复后的 Collection 的目标 Database 名称。如果未设置，则使用源 Database。

**返回类型：**

*int64, error*

**返回：**

恢复任务 ID。将此 ID 与 `GetRestoreSnapshotState()` 搭配使用，以跟踪恢复进度。如果快照不存在或操作失败，则返回错误。

**异常：**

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

option := milvusclient.NewRestoreSnapshotOption("backup_20260418", "my_collection", "restored_collection")

jobID, err := cli.RestoreSnapshot(ctx, option)
if err != nil {
	// handle error
}

fmt.Printf("Restore job started: %d\n", jobID)
```
