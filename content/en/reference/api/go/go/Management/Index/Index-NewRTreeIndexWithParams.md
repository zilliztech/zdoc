---
title: "NewRTreeIndexWithParams() | Go"
slug: /go/go/Index-NewRTreeIndexWithParams
sidebar_label: "NewRTreeIndexWithParams()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This function creates an RTree index configuration for spatial data queries on geometry fields. | Go"
type: origin
token: shared-Index-NewRTreeIndexWithParams
displayed_sidebar: goSidebar

---

# NewRTreeIndexWithParams()

This function creates an RTree index configuration for spatial data queries on geometry fields.

```go
func NewRTreeIndexWithParams() Index
```

**RETURNS:**

*[Index](./Index-Index)*

An index configuration instance. Pass this to `CreateIndex()` via the index option.

## Example\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewRTreeIndexWithParams()

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "geometry_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
