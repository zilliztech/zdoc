---
title: "NewFMIndex() | Go"
slug: /go/go/Index-NewFMIndex
sidebar_label: "NewFMIndex()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "This operation creates an FM-index configuration for full-text search over large text collections. | Go"
type: docx
token: Ssc4diNLwoorWTxbH6ecs2ZenAd
sidebar_position: 28
keywords: 
  - milvus open source
  - how does milvus work
  - Zilliz vector database
  - Zilliz database
  - zilliz
  - zilliz cloud
  - cloud
  - NewFMIndex
  - gov230
displayed_sidebar: goSidebar

---

# NewFMIndex()

This function creates an FM-index scalar index: an exact byte-level substring index for VARCHAR that answers anchored LIKE (prefix / infix / suffix) with no candidate recheck.

```go
func NewFMIndex() *FMIndex
```

**RETURNS:**

*[Index](./Index-Index)*

An index configuration instance. Pass this to `CreateIndex()` via the index option. Both build params are optional; leave them unset to take the server defaults.

**BUILDER METHODS:**

- `WithIndexName(name string) *FMIndex`

    Sets the name of the index.

- `WithSaSampleRate(rate int) *FMIndex`

    Sets the suffix-array sampling rate, trading index size against locate latency (it does not affect count-only queries). Must be in [4, 256]; the server default is 8.

- `WithBlockBytes(blockBytes int) *FMIndex`

    Sets the rank-directory block granularity in bytes. Must be a power of two in [8, 128]; the server default is 64. Larger blocks shrink the resident directory at no throughput cost up to ~64.

## Example\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewFMIndex()

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "text_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
