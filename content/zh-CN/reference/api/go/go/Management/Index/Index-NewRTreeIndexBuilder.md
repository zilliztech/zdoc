---
title: "NewRTreeIndexBuilder() | Go"
slug: /go/go/Index-NewRTreeIndexBuilder
sidebar_label: "NewRTreeIndexBuilder()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此函数会创建一个构建器，用于为几何字段上的空间数据查询构建 RTree 索引配置。 | Go"
type: origin
token: shared-Index-NewRTreeIndexBuilder
displayed_sidebar: goSidebar

---

# NewRTreeIndexBuilder()

此函数会创建一个构建器，用于为几何字段上的空间数据查询构建 RTree 索引配置。

```go
func NewRTreeIndexBuilder() *RTreeIndexBuilder
```

**返回：**

*[Index](./Index-Index)*

一个索引配置实例。在返回的构建器上调用 `Build()`，然后通过索引选项将结果传递给 `CreateIndex()`。

**构建器方法：**

- `Build() Index`

    返回构建好的 RTree 索引。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewRTreeIndexBuilder().Build()

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "geometry_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
