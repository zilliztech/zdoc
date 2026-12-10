---
title: "RefreshExternalCollectionState | Go"
slug: /go/go/Collection-RefreshExternalCollectionState
sidebar_label: "RefreshExternalCollectionState"
beta: false
added_since: v3.0.0
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "A RefreshExternalCollectionState instance enumerates the possible states of a refresh external collection job. A refresh job transitions from `RefreshStateInProgress` to `RefreshStateCompleted` or `RefreshStateFailed`. | Go"
type: docx
token: Or8Gd2JEIo1swQxD3QTccFoBn9b
sidebar_position: 35
keywords: 
  - vector search algorithms
  - Question answering system
  - llm-as-a-judge
  - hybrid vector search
  - zilliz
  - zilliz cloud
  - cloud
  - RefreshExternalCollectionState
  - gov230
displayed_sidebar: goSidebar

---

# RefreshExternalCollectionState

Enumerates the possible states of a refresh external collection job. A refresh job transitions from `RefreshStateInProgress` to `RefreshStateCompleted` or `RefreshStateFailed`.

```go
type RefreshExternalCollectionState milvuspb.RefreshExternalCollectionState
```

**Constants:**

- **RefreshStatePending** = RefreshExternalCollectionState(RefreshExternalCollectionState_RefreshPending)

    The refresh job is pending.

- **RefreshStateInProgress** = RefreshExternalCollectionState(RefreshExternalCollectionState_RefreshInProgress)

    The refresh job is in progress.

- **RefreshStateCompleted** = RefreshExternalCollectionState(RefreshExternalCollectionState_RefreshCompleted)

    The refresh job has completed.

- **RefreshStateFailed** = RefreshExternalCollectionState(RefreshExternalCollectionState_RefreshFailed)

    The refresh job has failed.

**METHODS:**

- `String() string`

    Returns the string representation of the state.

## Example\{#example}

Demonstrates RefreshExternalCollectionState usage.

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
