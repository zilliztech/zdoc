---
title: "GetPersistentSegmentInfo() | Go"
slug: /go/go/Management-GetPersistentSegmentInfo
sidebar_label: "GetPersistentSegmentInfo()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作返回 Collection 中持久化数据 Segment 的信息。 | Go"
type: docx
token: WYiEdG01Oo8BgHxnjA3ci72insg
sidebar_position: 13
keywords: 
  - DiskANN
  - 稀疏向量
  - 向量维度
  - ANN 搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - GetPersistentSegmentInfo
  - gov230
displayed_sidebar: goSidebar

---

# GetPersistentSegmentInfo()

此操作返回 Collection 中持久化数据 Segment 的信息。

```go
func (c *Client) GetPersistentSegmentInfo(ctx context.Context, option GetPersistentSegmentInfoOption) ([]*entity.Segment, error)
```

**返回类型：**

*[]*entity.Segment, error*

**返回：**

返回持久化 Segment 详情列表，其中包括 Entity 相关信息。如果操作失败，则返回错误。

```go
type Segment struct {
    ID           int64
    CollectionID int64
    ParititionID int64
    NumRows      int64
    State        commonpb.SegmentState
}
```

**参数：**

- **ID** （*int64*） -
Segment 的唯一标识符。

- **CollectionID** （*int64*） -
Segment 所属 Collection 的标识符。

- **ParititionID** （*int64*） -
Segment 所属 Partition 的标识符。

- **NumRows** （*int64*） -
Segment 中的行数。

- **State** （*commonpb.SegmentState*） -
Segment 的当前状态。

**方法：**

- `Flushed() bool`

    当 Segment 处于已刷写状态时返回 true。

**错误处理：**

- **error**

    检查 `err != nil` 以获取失败详情。

## 示例\{#example}

```go
import (
	"context"
	"fmt"
	"log"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: "YOUR_CLUSTER_ENDPOINT",
})
if err != nil {
	log.Fatal("failed to connect to milvus server: ", err.Error())
}
defer cli.Close(ctx)

segments, err := cli.GetPersistentSegmentInfo(ctx, milvusclient.NewGetPersistentSegmentInfoOption("quick_setup"))
if err != nil {
	// handle error
}
fmt.Println(segments)
```
