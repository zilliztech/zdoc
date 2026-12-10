---
title: "ListSnapshots() | Go"
slug: /go/go/Snapshot-ListSnapshots
sidebar_label: "ListSnapshots()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation lists all snapshot names for a specified collection. | Go"
type: docx
token: Bs3OdQ56zohZEbx9KaHcInM4nHh
sidebar_position: 7
keywords: 
  - Natural language search
  - Similarity Search
  - multimodal RAG
  - llm hallucinations
  - zilliz
  - zilliz cloud
  - cloud
  - ListSnapshots()
  - gov230
displayed_sidebar: goSidebar

---

# ListSnapshots()

This operation lists all snapshot names for a specified collection.

```go
func (c *Client) ListSnapshots(ctx context.Context, opt ListSnapshotsOption, callOptions ...grpc.CallOption) ([]string, error)
```

## Request Syntax\{#request-syntax}

```go
option := milvusclient.NewListSnapshotsOption(collectionName).
    WithDbName(dbName)

result, err := cli.ListSnapshots(ctx, option)
```

**PARAMETERS:**

- **collectionName** (*string*)

    The name of the target collection.

**BUILDER METHODS:**

- `WithCollectionName(collectionName string)`

    This sets the name of the target collection.

- `WithDbName(dbName string)`

    This sets the database name. If not set, the default database is used.

**RETURN TYPE:**

*[]string, error*

**RETURNS:**

A list of snapshot names. Returns an error if the operation fails.

**ERROR HANDLING:**

- **error**

    Check err != nil for failure details.

## Example\{#example}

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

option := milvusclient.NewListSnapshotsOption("my_collection")

snapshots, err := cli.ListSnapshots(ctx, option)
if err != nil {
	// handle error
}

fmt.Println(snapshots)
```
