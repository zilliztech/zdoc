---
title: "DescribeSnapshot() | Go"
slug: /go/go/Snapshot-DescribeSnapshot
sidebar_label: "DescribeSnapshot()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会检索特定快照的详细元数据，包括源 Collection、Partition 名称、创建时间戳和存储位置。 | Go"
type: docx
token: NM44dNuQtoKR9UxlEbqcZrVUnpb
sidebar_position: 2
keywords: 
  - 自然语言搜索
  - 相似性搜索
  - 多模态 RAG
  - LLM 幻觉
  - Zilliz
  - Zilliz Cloud
  - 云
  - DescribeSnapshot()
  - gov230
displayed_sidebar: goSidebar

---

# DescribeSnapshot()

此操作会检索特定快照的详细元数据，包括源 Collection、Partition 名称、创建时间戳和存储位置。

```go
func (c *Client) DescribeSnapshot(ctx context.Context, opt DescribeSnapshotOption, callOptions ...grpc.CallOption) (*milvuspb.DescribeSnapshotResponse, error)
```

## 请求语法\{#request-syntax}

```go
option := client.NewDescribeSnapshotOption(snapshotName, collectionName).
    WithDbName(dbName string)

result, err := client.DescribeSnapshot(option)
```

**参数：**

- **snapshotName** （*string*）

    要描述的快照名称。

- **collectionName** （*string*）

    该快照所属 Collection 的名称。

**构建器方法：**

- `WithDbName(dbName string)`

    设置指定 Collection 所属的 Database。

**返回类型：**

*milvuspb.DescribeSnapshotResponse, error*

**返回值：**

一个 DescribeSnapshotResponse 对象，包含详细的快照元数据。

```go
type DescribeSnapshotResponse struct {
    Name           string
    Description    string
    CollectionName string
    CreateTs       int64
    S3Location     string
    PartitionNames []string
}
```

**构建器方法：**

- **Name** （*string*）

    快照名称。

- **Description** （*string*）

    快照描述。

- **CollectionName** （*string*）

    源 Collection 名称。

- **CreateTs** （*int64*）

    创建时间戳，单位为毫秒。

- **S3Location** （*string*）

    快照数据的 S3 存储位置。

- **PartitionNames** （*[]string*）

    快照中包含的 Partition 名称列表。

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

option := milvusclient.NewDescribeSnapshotOption("backup_20260418", "my_collection")

resp, err := cli.DescribeSnapshot(ctx, option)
if err != nil {
	// handle error
}

fmt.Println(resp.GetName())
fmt.Println(resp.GetCollectionName())
fmt.Println(resp.GetPartitionNames())
fmt.Println(resp.GetCreateTs())
fmt.Println(resp.GetS3Location())
```
