---
title: "Index | Go"
slug: /go/go/Index-Index
sidebar_label: "Index"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "Interface for index configuration. Use constructor functions like NewAutoIndex() or NewHNSWIndex() to create instances. | Go"
type: docx
token: ERQodkjAzotUQ3xKvA8c6jmLn3e
sidebar_position: 1
keywords: 
  - What are vector embeddings
  - vector database tutorial
  - how do vector databases work
  - vector db comparison
  - zilliz
  - zilliz cloud
  - cloud
  - Index
  - gov230
displayed_sidebar: goSidebar

---

# Index

Interface for index configuration. Use constructor functions like NewAutoIndex() or NewHNSWIndex() to create instances.

```go
type Index interface {
    Name() string
    IndexType() IndexType
    Params() map[string]string
}
```

**METHODS:**

- `Name() string`

    Returns the name of the index.

- `IndexType() [IndexType](../IndexType.md)`

    Returns the index algorithm type.

- `Params() map[string]string`

    Returns the index parameters as a key-value map.

## Example\{#example}

Demonstrates Index usage.

```go
import (
	"context"

	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/index"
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

idx := index.NewHNSWIndex(entity.COSINE, 32, 128)

task, err := cli.CreateIndex(ctx, milvusclient.NewCreateIndexOption("my_collection", "vector", idx))
if err != nil {
	// handle error
}
err = task.Await(ctx)
if err != nil {
	// handle error
}
```