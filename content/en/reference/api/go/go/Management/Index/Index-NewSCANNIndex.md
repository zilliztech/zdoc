---
title: "NewSCANNIndex() | Go"
slug: /go/go/Index-NewSCANNIndex
sidebar_label: "NewSCANNIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This function creates a SCANN (Scalable Nearest Neighbors) index configuration for fast approximate search. | Go"
type: origin
token: shared-Index-NewSCANNIndex
displayed_sidebar: goSidebar

---

# NewSCANNIndex()

This function creates a SCANN (Scalable Nearest Neighbors) index configuration for fast approximate search.

```go
func NewSCANNIndex(metricType MetricType, nlist int, withRawData bool) Index
```

**PARAMETERS:**

- **[metricType](./Management-MetricType)** (*[MetricType](./Management-MetricType)*)

    The distance metric type for similarity search (e.g., entity.COSINE, entity.L2, entity.IP).

- **nlist** (*int*)

    The number of cluster units (inverted lists). Higher values speed up search but reduce recall. Typical range: 1-65536.

- **withRawData** (*bool*)

    Whether to store raw vectors alongside the index for reranking.

**RETURNS:**

*[Index](./Index-Index)*

An index configuration instance. Pass this to `CreateIndex()` via the index option.

## Example\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewSCANNIndex(entity.COSINE, 128, true)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
