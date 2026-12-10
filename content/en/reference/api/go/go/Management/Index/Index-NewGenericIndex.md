---
title: "NewGenericIndex() | Go"
slug: /go/go/Index-NewGenericIndex
sidebar_label: "NewGenericIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This function creates a generic index configuration with custom parameters for advanced use cases. | Go"
type: origin
token: shared-Index-NewGenericIndex
displayed_sidebar: goSidebar

---

# NewGenericIndex()

This function creates a generic index configuration with custom parameters for advanced use cases.

```go
func NewGenericIndex(name string, params map[string]string) GenericIndex
```

**PARAMETERS:**

- **name** (*string*)

    The name of the index.

- **params** (*map[string]string*)

    A map of custom index parameter key-value pairs.

**RETURNS:**

*[Index](./Index-Index)*

An index configuration instance. Pass this to `CreateIndex()` via the index option.

**BUILDER METHODS:**

- `WithMetricType(metricType [MetricType](../MetricType.md))`

    Sets the metric type of the index.

## Example\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewGenericIndex("my_index", map[string]string{"key": "value"})

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
