---
title: "AnnParam | Go"
slug: /go/go/AnnParam-AnnParam
sidebar_label: "AnnParam"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "Interface for approximate nearest neighbor search parameters. Use NewCustomAnnParam() to create a configurable instance. | Go"
type: docx
token: XV3adWSVho0zgfx6CZDc30GAnMc
sidebar_position: 1
keywords: 
  - Large language model
  - Vectorization
  - k nearest neighbor algorithm
  - ANNS
  - zilliz
  - zilliz cloud
  - cloud
  - AnnParam
  - gov230
displayed_sidebar: goSidebar

---

# AnnParam

Interface for approximate nearest neighbor search parameters. Use NewCustomAnnParam() to create a configurable instance.

```go
type AnnParam interface {
    Params() map[string]any
}
```

**METHODS:**

- `Params() map[string]any`

    Returns the search parameters as a key-value map.

- `WithRadius(radius float64)`

    Sets the radius for a range search.

- `WithRangeFilter(rangeFilter float64)`

    Sets the range filter bound for a range search.

- `WithExtraParam(key string, value any)`

    Adds an arbitrary extra search parameter key-value pair.

## Example\{#example}

```go
import (
    "context"
    "fmt"

    "github.com/milvus-io/milvus/client/v3/entity"
    "github.com/milvus-io/milvus/client/v3/index"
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

queryVector := []float32{0.3580376395471989, -0.6023495712049978, 0.18414012509913835, -0.26286205330961354, 0.9029438446296592}

// Create AnnParam for HNSW search (ef controls recall vs speed)
annParam := index.NewHNSWAnnParam(64) // ef = 64

results, err := cli.Search(ctx, milvusclient.NewSearchOption(
    "my_collection", 10, []entity.Vector{entity.FloatVector(queryVector)},
).WithAnnParam(annParam))
if err != nil {
    // handle error
}
fmt.Println(results)
```
