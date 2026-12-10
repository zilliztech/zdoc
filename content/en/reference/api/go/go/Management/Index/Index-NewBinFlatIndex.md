---
title: "NewBinFlatIndex() | Go"
slug: /go/go/Index-NewBinFlatIndex
sidebar_label: "NewBinFlatIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This function creates a BIN_FLAT index configuration for exact nearest neighbor search on binary vectors. | Go"
type: origin
token: shared-Index-NewBinFlatIndex
displayed_sidebar: goSidebar

---

# NewBinFlatIndex()

This function creates a BIN_FLAT index configuration for exact nearest neighbor search on binary vectors.

```go
func NewBinFlatIndex(metricType MetricType) Index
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
idx := index.NewBinFlatIndex(entity.COSINE)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
