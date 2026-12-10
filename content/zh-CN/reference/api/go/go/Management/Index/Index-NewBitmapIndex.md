---
title: "NewBitmapIndex() | Go"
slug: /go/go/Index-NewBitmapIndex
sidebar_label: "NewBitmapIndex()"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "此函数为低基数标量字段上的高效过滤创建位图索引配置。 | Go"
type: docx
token: EhzHdkYfUoOsprxhtPNcmMPKnEc
sidebar_position: 5
keywords: 
  - Pinecone 向量 Database
  - 音频搜索
  - 什么是语义搜索
  - 嵌入模型
  - zilliz
  - Zilliz Cloud
  - 云
  - NewBitmapIndex()
  - gov230
displayed_sidebar: goSidebar

---

# NewBitmapIndex()

此函数为低基数标量字段上的高效过滤创建位图索引配置。

```go
func NewBitmapIndex() Index
```

**返回值：**

*[Index](./Index-Index)*

一个索引配置实例。通过索引选项将其传递给 `CreateIndex()`。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewBitmapIndex()

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
