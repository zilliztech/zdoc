---
title: "NewCustomAnnParam() | Go"
slug: /go/go/AnnParam-NewCustomAnnParam
sidebar_label: "NewCustomAnnParam()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This function creates a custom ANN search parameter set that allows you to configure arbitrary search parameters. | Go"
type: origin
token: shared-AnnParam-NewCustomAnnParam
displayed_sidebar: goSidebar

---

# NewCustomAnnParam()

This function creates a custom ANN search parameter set that allows you to configure arbitrary search parameters.

```go
func NewCustomAnnParam() CustomAnnParam
```

**RETURNS:**

*[AnnParam](./AnnParam-AnnParam)*

An ANN search parameter instance. Pass this to a search option via `WithAnnParam()`.

## Example\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create ANN search parameters
param := index.NewCustomAnnParam()

// Use with a search option
option := milvusclient.NewSearchOption("collection_name", limit, vectors).
    WithAnnParam(param)
```
