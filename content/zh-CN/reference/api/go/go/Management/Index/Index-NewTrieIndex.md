---
title: "NewTrieIndex() | Go"
slug: /go/go/Index-NewTrieIndex
sidebar_label: "NewTrieIndex()"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "此函数会创建一个 Trie 索引配置，以便基于前缀高效筛选字符串字段。 | Go"
type: docx
token: MSFrdlGjaoh9zdxHuZqcf6VsnDw
sidebar_position: 26
keywords: 
  - Zilliz
  - Milvus 向量 Database
  - Milvus Database
  - Milvus 向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - NewTrieIndex()
  - gov230
displayed_sidebar: goSidebar

---

# NewTrieIndex()

此函数会为字符串字段创建 Trie 索引配置。

```go
func NewTrieIndex() Index
```

**返回：**

*[Index](./Index-Index)*

一个索引配置实例。通过索引选项将此实例传递给 `CreateIndex()`。

## 示例\{#example}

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
