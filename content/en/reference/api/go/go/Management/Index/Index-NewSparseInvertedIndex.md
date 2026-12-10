---
title: "NewSparseInvertedIndex() | Go"
slug: /go/go/Index-NewSparseInvertedIndex
sidebar_label: "NewSparseInvertedIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This function creates a SPARSE_INVERTED_INDEX configuration for sparse vector search using an inverted index structure. | Go"
type: origin
token: shared-Index-NewSparseInvertedIndex
displayed_sidebar: goSidebar

---

# NewSparseInvertedIndex()

This function creates a SPARSE_INVERTED_INDEX configuration for sparse vector search using an inverted index structure.

```go
func NewSparseInvertedIndex(metricType MetricType, dropRatio float64) Index
```

**PARAMETERS:**

- **[metricType](./Management-MetricType)** (*[MetricType](./Management-MetricType)*)

    The distance metric type for similarity search (e.g., entity.COSINE, entity.L2, entity.IP).

- **dropRatio** (*float64*)

    The ratio of small vector values to drop during indexing. Range: [0, 1).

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
idx := index.NewSparseInvertedIndex(entity.COSINE, 0.2)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
