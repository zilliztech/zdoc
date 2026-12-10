---
title: "NewGPUIVPPQIndex() | Go"
slug: /go/go/Index-NewGPUIVPPQIndex
sidebar_label: "NewGPUIVPPQIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This function creates a GPU IVF_PQ index configuration for GPU-accelerated search with product quantization. | Go"
type: origin
token: shared-Index-NewGPUIVPPQIndex
displayed_sidebar: goSidebar

---

# NewGPUIVPPQIndex()

This function creates a GPU IVF_PQ index configuration for GPU-accelerated search with product quantization.

```go
func NewGPUIVPPQIndex(metricType MetricType) Index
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
idx := index.NewGPUIVPPQIndex(entity.COSINE)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
