---
title: "CompactionState | Go"
slug: /go/go/Management-CompactionState
sidebar_label: "CompactionState"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "Enumerates the possible states of a compaction operation. | Go"
type: docx
token: StsddnE0ho6w73xxaGucPja3nMc
sidebar_position: 3
keywords: 
  - hybrid search
  - lexical search
  - nearest neighbor search
  - Agentic RAG
  - zilliz
  - zilliz cloud
  - cloud
  - CompactionState
  - gov230
displayed_sidebar: goSidebar

---

# CompactionState

Enumerates the possible states of a compaction operation.

```go
type CompactionState commonpb.CompactionState
```

**Constants:**

- **CompactionStateRunning** = CompactionState(commonpb.CompactionState_Executing)

    The compaction operation is currently executing.

- **CompactionStateCompleted** = CompactionState(commonpb.CompactionState_Completed)

    The compaction operation has completed.

## Example\{#example}

Demonstrates CompactionState usage.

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