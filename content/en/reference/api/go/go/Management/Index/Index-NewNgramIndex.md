---
title: "NewNgramIndex() | Go"
slug: /go/go/Index-NewNgramIndex
sidebar_label: "NewNgramIndex()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "This operation creates an n-gram index configuration over a text field, tokenizing text into overlapping n-grams bounded by minGram and maxGram for substring matching. | Go"
type: docx
token: L4Trd2cEUoe8zQxtAb8cDNr7nkc
sidebar_position: 32
keywords: 
  - Video deduplication
  - Video similarity search
  - Vector retrieval
  - Audio similarity search
  - zilliz
  - zilliz cloud
  - cloud
  - NewNgramIndex
  - gov230
displayed_sidebar: goSidebar

---

# NewNgramIndex()

This function creates an NGRAM index for VARCHAR fields and JSON paths. By indexing every n-gram in [minGram, maxGram] it accelerates the substring operators — LIKE prefix / infix / suffix and regex match.

```go
func NewNgramIndex(minGram, maxGram int) Index
```

**PARAMETERS:**

- **minGram** (*int*)

    The minimum n-gram length. Required; the server rejects an NGRAM index that omits it.

- **maxGram** (*int*)

    The maximum n-gram length. Required; the server rejects an NGRAM index that omits it.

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
idx := index.NewNgramIndex(2, 4)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "text_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
