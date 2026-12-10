---
title: "NewDiskAnnParam() | Go"
slug: /go/go/AnnParam-NewDiskAnnParam
sidebar_label: "NewDiskAnnParam()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This function creates an ANN search parameter set for DiskANN index with a configurable search list size. | Go"
type: origin
token: shared-AnnParam-NewDiskAnnParam
displayed_sidebar: goSidebar

---

# NewDiskAnnParam()

This function creates an ANN search parameter set for DiskANN index with a configurable search list size.

```go
func NewDiskAnnParam(searchList int) diskANNParam
```

**PARAMETERS:**

- **searchList** (*int*)

    The size of the search list for DiskANN. Higher values improve recall at the cost of latency.

**RETURNS:**

*[AnnParam](./AnnParam-AnnParam)*

An ANN search parameter instance. Pass this to a search option via `WithAnnParam()`.

**BUILDER METHODS:**

- `WithBeamwidth(beamwidth int)`

    Sets the maximum number of IO requests issued per search iteration.

## Example\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create ANN search parameters
param := index.NewDiskAnnParam(10)

// Use with a search option
option := milvusclient.NewSearchOption("collection_name", limit, vectors).
    WithAnnParam(param)
```
