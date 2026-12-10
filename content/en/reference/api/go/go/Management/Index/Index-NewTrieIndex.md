---
title: "NewTrieIndex() | Go"
slug: /go/go/Index-NewTrieIndex
sidebar_label: "NewTrieIndex()"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "This function creates a Trie index configuration for efficient prefix-based string field filtering. | Go"
type: docx
token: MSFrdlGjaoh9zdxHuZqcf6VsnDw
sidebar_position: 26
keywords: 
  - Zilliz
  - milvus vector database
  - milvus db
  - milvus vector db
  - zilliz
  - zilliz cloud
  - cloud
  - NewTrieIndex()
  - gov230
displayed_sidebar: goSidebar

---

# NewTrieIndex()

This function creates a Trie index configuration for string fields.

```go
func NewTrieIndex() Index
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
idx := index.NewTrieIndex()

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "string_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
