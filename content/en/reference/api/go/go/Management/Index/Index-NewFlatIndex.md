---
title: "NewFlatIndex() | Go"
slug: /go/go/Index-NewFlatIndex
sidebar_label: "NewFlatIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This function creates a FLAT (brute-force) index configuration for exact nearest neighbor search on small datasets. | Go"
type: origin
token: shared-Index-NewFlatIndex
displayed_sidebar: goSidebar

---

# NewFlatIndex()

This function creates a FLAT (brute-force) index configuration for exact nearest neighbor search on small datasets.

```go
func NewFlatIndex(metricType MetricType) Index
```

**PARAMETERS:**

- **[metricType](./Management-MetricType)** (*[MetricType](./Management-MetricType)*)

    The distance metric type for similarity search (e.g., entity.COSINE, entity.L2, entity.IP).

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
idx := index.NewFlatIndex(entity.COSINE)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
