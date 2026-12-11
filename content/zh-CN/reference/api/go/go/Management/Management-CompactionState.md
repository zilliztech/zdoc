---
title: "CompactionState | Go"
slug: /go/go/Management-CompactionState
sidebar_label: "CompactionState"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "枚举 Compaction 操作可能处于的状态。 | Go"
type: docx
token: StsddnE0ho6w73xxaGucPja3nMc
sidebar_position: 3
keywords: 
  - 混合搜索
  - 词法搜索
  - 最近邻搜索
  - Agentic RAG
  - Zilliz
  - Zilliz Cloud
  - 云
  - CompactionState
  - gov230
displayed_sidebar: goSidebar

---

# CompactionState

枚举 Compaction 操作可能处于的状态。

```go
type CompactionState commonpb.CompactionState
```

**常量：**

- **CompactionStateRunning** = CompactionState(commonpb.CompactionState_Executing)

    Compaction 操作当前正在执行。

- **CompactionStateCompleted** = CompactionState(commonpb.CompactionState_Completed)

    Compaction 操作已完成。

## 示例\{#example}

演示 CompactionState 的用法。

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

state, err := cli.GetCompactionState(ctx, milvusclient.NewGetCompactionStateOption(123))
if err != nil {
	// handle error
}
fmt.Println(state)

if state == entity.CompactionStateCompleted {
	// compaction finished
}
```
