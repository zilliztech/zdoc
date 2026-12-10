---
title: "RefreshExternalCollectionState | Go"
slug: /go/go/Collection-RefreshExternalCollectionState
sidebar_label: "RefreshExternalCollectionState"
beta: false
added_since: v3.0.0
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "RefreshExternalCollectionState 实例会枚举刷新外部 Collection 作业可能处于的状态。刷新作业会从 `RefreshStateInProgress` 转换为 `RefreshStateCompleted` 或 `RefreshStateFailed`。 | Go"
type: docx
token: Or8Gd2JEIo1swQxD3QTccFoBn9b
sidebar_position: 35
keywords: 
  - 向量搜索算法
  - 问答系统
  - LLM 作为评判者
  - 混合向量搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - RefreshExternalCollectionState
  - gov230
displayed_sidebar: goSidebar

---

# RefreshExternalCollectionState

枚举刷新外部 Collection 作业可能处于的状态。刷新作业会从 `RefreshStateInProgress` 转换为 `RefreshStateCompleted` 或 `RefreshStateFailed`。

```go
type RefreshExternalCollectionState milvuspb.RefreshExternalCollectionState
```

**常量：**

- **RefreshStatePending** = RefreshExternalCollectionState(RefreshExternalCollectionState_RefreshPending)

    刷新作业处于待处理状态。

- **RefreshStateInProgress** = RefreshExternalCollectionState(RefreshExternalCollectionState_RefreshInProgress)

    刷新作业正在进行中。

- **RefreshStateCompleted** = RefreshExternalCollectionState(RefreshExternalCollectionState_RefreshCompleted)

    刷新作业已完成。

- **RefreshStateFailed** = RefreshExternalCollectionState(RefreshExternalCollectionState_RefreshFailed)

    刷新作业已失败。

**方法：**

- `String() string`

    返回该状态的字符串表示形式。

## 示例\{#example}

演示 RefreshExternalCollectionState 的用法。

```go
import (
	"context"
	"fmt"

	"github.com/milvus-io/milvus/client/v3/entity"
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

info, err := cli.GetRefreshExternalCollectionProgress(ctx, milvusclient.NewGetRefreshExternalCollectionProgressOption(123))
if err != nil {
	// handle error
}

switch info.State {
case entity.RefreshStatePending, entity.RefreshStateInProgress:
	fmt.Println("refresh in progress")
case entity.RefreshStateCompleted:
	fmt.Println("refresh completed")
case entity.RefreshStateFailed:
	fmt.Println("refresh failed:", info.Reason)
}
```
