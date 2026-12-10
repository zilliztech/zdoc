---
title: "NewJSONPathIndex() | Go"
slug: /go/go/Index-NewJSONPathIndex
sidebar_label: "NewJSONPathIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此函数为嵌套在 JSON 文档中的字段创建 JSON 路径标量索引。 | Go"
type: origin
token: shared-Index-NewJSONPathIndex
displayed_sidebar: goSidebar

---

# NewJSONPathIndex()

此函数为嵌套在 JSON 文档中的字段创建 JSON 路径标量索引。

```go
func NewJSONPathIndex(indexType IndexType, jsonCastType string, jsonPath string) *JSONPathIndex
```

**参数：**

- **indexType** (*[IndexType](./Management-IndexType)*)

    要应用于该 JSON 路径的标量索引类型，例如 `Inverted` 或 `Sorted`。

- **jsonCastType** (*string*)

    用于解释该 JSON 路径上的值的类型，例如 `int64`、`float` 和 `varchar`。

- **jsonPath** (*string*)

    JSON 文档中目标字段的路径。

**返回：**

*[Index](./Index-Index)*

一个索引配置实例。通过索引选项将其传递给 `CreateIndex()`。

**构建器方法：**

- `WithIndexName(name string) *JSONPathIndex`

    设置索引的名称。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration for a JSON path
idx := index.NewJSONPathIndex(index.Inverted, "varchar", "metadata.category").WithIndexName("category_idx")

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "metadata", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
