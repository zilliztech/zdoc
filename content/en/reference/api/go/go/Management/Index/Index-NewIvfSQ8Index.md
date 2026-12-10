---
title: "NewIvfSQ8Index() | Go"
slug: /go/go/Index-NewIvfSQ8Index
sidebar_label: "NewIvfSQ8Index()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This function creates an IVF_SQ8 index configuration that uses 8-bit scalar quantization to reduce memory usage. | Go"
type: origin
token: shared-Index-NewIvfSQ8Index
displayed_sidebar: goSidebar

---

# NewIvfSQ8Index()

This function creates an IVF_SQ8 index configuration that uses 8-bit scalar quantization to reduce memory usage.

```go
func NewIvfSQ8Index(metricType MetricType, nlist int) Index
```

**PARAMETERS:**

- **[metricType](./Management-MetricType)** (*[MetricType](./Management-MetricType)*)

    The distance metric type for similarity search (e.g., entity.COSINE, entity.L2, entity.IP).

- **nlist** (*int*)

    The number of cluster units (inverted lists). Higher values speed up search but reduce recall. Typical range: 1-65536.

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
idx := index.NewIvfSQ8Index(entity.COSINE, 128)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
