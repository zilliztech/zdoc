---
title: "NewHNSWSQAnnParam() | Go"
slug: /go/go/AnnParam-NewHNSWSQAnnParam
sidebar_label: "NewHNSWSQAnnParam()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "This operation creates a search parameter configuration for an HNSWSQ index, tuning search-time behavior of a scalar-quantized HNSW graph. | Go"
type: docx
token: EYsfdEOCqow86txk8EUcXRB6ndf
sidebar_position: 14
keywords: 
  - Deep Learning
  - Knowledge base
  - natural language processing
  - AI chatbots
  - zilliz
  - zilliz cloud
  - cloud
  - NewHNSWSQAnnParam
  - gov230
displayed_sidebar: goSidebar

---

# NewHNSWSQAnnParam()

This function creates an ANN search parameter set for the HNSW_SQ index with a configurable ef (search scope) value.

```go
func NewHNSWSQAnnParam(ef int) *hnswQuantAnnParam
```

**PARAMETERS:**

- **ef** (*int*)

    The size of the dynamic candidate list during search. Higher values improve recall but increase latency. Must be >= topK.

**RETURNS:**

*[AnnParam](./AnnParam-AnnParam)*

An ANN search parameter instance. Pass this to a search option via `WithAnnParam()`.

**BUILDER METHODS:**

- `WithRefineK(refineK float64)`

    Sets how many candidates the refine index re-ranks, as a multiple of the requested top-k. Fractional values such as 1.5 are meaningful. Only useful on an index built with `WithRefineType`.

- `WithSeedEf(seedEf int)`

    Sets the ef used to seed an iterator search.

## Example\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create ANN search parameters
param := index.NewHNSWSQAnnParam(10)

// Use with a search option
option := milvusclient.NewSearchOption("collection_name", limit, vectors).
    WithAnnParam(param)
```
