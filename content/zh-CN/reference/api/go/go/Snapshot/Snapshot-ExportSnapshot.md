---
title: "ExportSnapshot() | Go"
slug: /go/go/Snapshot-ExportSnapshot
sidebar_label: "ExportSnapshot()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作将快照导出到对象存储。导出会异步运行，请使用 `GetExportSnapshotState()` 监控进度。 | Go"
type: origin
token: shared-Snapshot-ExportSnapshot
displayed_sidebar: goSidebar

---

# ExportSnapshot()

此操作将快照导出到对象存储。导出会异步运行，请使用 `GetExportSnapshotState()` 监控进度。

```go
func (c *Client) ExportSnapshot(ctx context.Context, opt ExportSnapshotOption, callOptions ...grpc.CallOption) (int64, error)
```

## 请求语法\{#request-syntax}

```go
option := milvusclient.NewExportSnapshotOption(name, collectionName, targetS3Path).
    WithDbName(dbName).
    WithExternalSpec(externalSpec).
    WithRequestTimeout(timeout)

jobID, err := cli.ExportSnapshot(ctx, option)
```

**参数：**

- **name**（*string*）

    要导出的快照名称。

- **collectionName**（*string*）

    该快照所取自的 Collection 的名称。

- **targetS3Path**（*string*）

    快照数据导出到的对象存储路径。

**构建器方法：**

- `NewExportSnapshotOption(name string, collectionName string, targetS3Path string)`

    创建用于导出快照的新选项。

- `WithDbName(dbName string)`

    设置该 Collection 的 Database 名称。

- `WithExternalSpec(externalSpec string)`

    设置导出所用的外部存储规范（例如自定义 Endpoint 凭据）。

- `WithRequestTimeout(timeout time.Duration)`

    设置导出请求的超时时间。该值默认为 `120 * time.Second`。

**返回类型：**

*int64, error*

**返回：**

成功时返回导出作业 ID。可使用此 ID 配合 `GetExportSnapshotState()` 跟踪导出进度。如果操作失败，则返回错误。

**错误处理：**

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

milvusAddr := "YOUR_CLUSTER_ENDPOINT"

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: milvusAddr,
})
if err != nil {
	// handle error
}

defer cli.Close(ctx)

jobID, err := cli.ExportSnapshot(ctx, milvusclient.NewExportSnapshotOption("my_snapshot", "quick_setup", "s3://my-bucket/export/"))
if err != nil {
	// handle error
}

fmt.Printf("Export job started: %d\n", jobID)
```
