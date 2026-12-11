---
title: "LoadState | Go"
slug: /go/go/Management-LoadState
sidebar_label: "LoadState"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "表示 Collection 或 Partition 的加载状态，包括进度百分比。 | Go"
type: docx
token: XWSAdFkdDoaDPnxOtkEcuFETngL
sidebar_position: 19
keywords: 
  - 问答系统
  - LLM 作为评判器
  - 混合向量搜索
  - 视频去重
  - zilliz
  - Zilliz Cloud
  - 云
  - LoadState
  - gov230
displayed_sidebar: goSidebar

---

# LoadState

表示 Collection 或 Partition 的加载状态，包括进度百分比。

```go
type LoadState struct {
    State LoadStateCode
    Progress int64
}
```

**参数：**

- **State**（*LoadStateCode*）

    Collection 或 Partition 的当前加载状态。

    **常量：**

    - **LoadStateLoading**

        Collection 或 Partition 正在加载。

    - **LoadStateLoaded**

        Collection 或 Partition 已完全加载。

    - **LoadStateUnloading**

        Collection 或 Partition 正在释放。

    - **LoadStateNotLoad**

        Collection 或 Partition 未加载。

- **Progress**（*int64*）

    进度百分比。

## 示例\{#example}

演示 LoadState 的用法。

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

loadState, err := cli.GetLoadState(ctx, milvusclient.NewGetLoadStateOption("quick_setup"))
if err != nil {
	// handle error
}
fmt.Println(loadState.State, loadState.Progress)

if loadState.State == entity.LoadStateLoaded {
	// collection is ready for search
}
```
