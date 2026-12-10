---
title: "LoadState | Go"
slug: /go/go/Management-LoadState
sidebar_label: "LoadState"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "Represents the load state of a collection or partition, including progress percentage. | Go"
type: docx
token: XWSAdFkdDoaDPnxOtkEcuFETngL
sidebar_position: 19
keywords: 
  - Question answering system
  - llm-as-a-judge
  - hybrid vector search
  - Video deduplication
  - zilliz
  - zilliz cloud
  - cloud
  - LoadState
  - gov230
displayed_sidebar: goSidebar

---

# LoadState

Represents the load state of a collection or partition, including progress percentage.

```go
type LoadState struct {
    State LoadStateCode
    Progress int64
}
```

**PARAMETERS:**

- **State** (*LoadStateCode*)

    The current load state of the collection or partitions.

    **Constants:**

    - **LoadStateLoading**

        The collection or partitions are being loaded.

    - **LoadStateLoaded**

        The collection or partitions have been fully loaded.

    - **LoadStateUnloading**

        The collection or partitions are being released.

    - **LoadStateNotLoad**

        The collection or partitions are not loaded.

- **Progress** (*int64*)

    The progress percentage.

## Example\{#example}

Demonstrates LoadState usage.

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