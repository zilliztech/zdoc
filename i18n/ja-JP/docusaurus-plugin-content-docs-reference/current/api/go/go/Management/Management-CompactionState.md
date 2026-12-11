---
title: "CompactionState | Go"
slug: /go/go/Management-CompactionState
sidebar_label: "CompactionState"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "Compaction 操作で取り得る状態を列挙します。 | Go"
type: docx
token: StsddnE0ho6w73xxaGucPja3nMc
sidebar_position: 3
keywords: 
  - ハイブリッド検索
  - 字句検索
  - 最近傍検索
  - Agentic RAG
  - zilliz
  - zilliz cloud
  - クラウド
  - CompactionState
  - gov230
displayed_sidebar: goSidebar

---

# CompactionState

Compaction 操作で取り得る状態を列挙します。

```go
type CompactionState commonpb.CompactionState
```

**定数:**

- **CompactionStateRunning** = CompactionState(commonpb.CompactionState_Executing)

    Compaction 操作は現在実行中です。

- **CompactionStateCompleted** = CompactionState(commonpb.CompactionState_Completed)

    Compaction 操作は完了しました。

## 例\{#example}

CompactionState の使用方法を示します。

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
