---
title: "NewRTreeIndexWithParams() | Go"
slug: /go/go/Index-NewRTreeIndexWithParams
sidebar_label: "NewRTreeIndexWithParams()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此函数为几何字段上的空间数据查询创建 RTree 索引配置。 | Go"
type: origin
token: shared-Index-NewRTreeIndexWithParams
displayed_sidebar: goSidebar

---

# NewRTreeIndexWithParams()

此函数为几何字段上的空间数据查询创建 RTree 索引配置。

```go
func NewRTreeIndexWithParams() Index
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
idx := index.NewRTreeIndexWithParams()

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "geometry_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
