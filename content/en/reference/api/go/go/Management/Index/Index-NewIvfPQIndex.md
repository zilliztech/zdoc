---
title: "NewIvfPQIndex() | Go"
slug: /go/go/Index-NewIvfPQIndex
sidebar_label: "NewIvfPQIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This function creates an IVF_PQ index configuration that combines clustering with product quantization for memory-efficient search. | Go"
type: origin
token: shared-Index-NewIvfPQIndex
displayed_sidebar: goSidebar

---

# NewIvfPQIndex()

This function creates an IVF_PQ index configuration that combines clustering with product quantization for memory-efficient search.

```go
func NewIvfPQIndex(metricType MetricType, nlist int, m int, nbits int) Index
```

**PARAMETERS:**

- **[metricType](./Management-MetricType)** (*[MetricType](./Management-MetricType)*)

    The distance metric type for similarity search (e.g., entity.COSINE, entity.L2, entity.IP).

- **nlist** (*int*)

    The number of cluster units (inverted lists). Higher values speed up search but reduce recall. Typical range: 1-65536.

- **m** (*int*)

    The m.

- **nbits** (*int*)

    The number of bits for product quantization encoding. Typically 8.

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
idx := index.NewIvfPQIndex(entity.COSINE, 128, 4, 8)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
