---
title: "UnpinSnapshotData() | Go"
slug: /go/go/Snapshot-UnpinSnapshotData
sidebar_label: "UnpinSnapshotData()"
beta: ON REQUEST
added_since: v3.0.0
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation unpins previously pinned snapshot data, allowing garbage collection to reclaim the files. | Go"
type: docx
token: NgKmd79aSob0ruxRuUEcZba7nge
sidebar_position: 11
keywords: 
  - milvus benchmark
  - managed milvus
  - Serverless vector database
  - milvus open source
  - zilliz
  - zilliz cloud
  - cloud
  - UnpinSnapshotData()
  - gov230
displayed_sidebar: goSidebar

---

# UnpinSnapshotData()

This operation unpins previously pinned snapshot data, allowing garbage collection to reclaim the files.

```go
func (c *Client) UnpinSnapshotData(ctx context.Context, opt UnpinSnapshotDataOption, callOptions ...grpc.CallOption) error
```

## Request Syntax\{#request-syntax}

```go
option := milvusclient.NewUnpinSnapshotDataOption(pinID)

err := cli.UnpinSnapshotData(ctx, option)
```

**PARAMETERS:**

- **pinID** (*int64*)

    The pin ID returned by `PinSnapshotData()`.

**BUILDER METHODS:**

- `NewUnpinSnapshotDataOption(pinID int64)`

    Creates a new option for the pin to release.

**RETURN TYPE:**

*error*

**RETURNS:**

Returns nil on success, or an error if the operation fails.

**ERROR HANDLING:**

- **error**

    Check `err != nil` for failure details.

## Example\{#example}

```go
import (
	"context"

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

err = cli.UnpinSnapshotData(ctx, milvusclient.NewUnpinSnapshotDataOption(pinID))
if err != nil {
	// handle error
}
```
