---
title: "NewGenericIndex() | Go"
slug: /go/go/Index-NewGenericIndex
sidebar_label: "NewGenericIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此函数使用自定义参数创建适用于高级用例的通用索引配置。 | Go"
type: origin
token: shared-Index-NewGenericIndex
displayed_sidebar: goSidebar

---

# NewGenericIndex()

此函数使用自定义参数创建适用于高级用例的通用索引配置。

```go
func NewGenericIndex(name string, params map[string]string) GenericIndex
```

**参数：**

- **name** (*string*)

    索引的名称。

- **params** (*map[string]string*)

    自定义索引参数键值对的映射。

**返回：**

*[Index](./Index-Index)*

索引配置实例。通过索引选项将其传递给 `CreateIndex()`。

**构建器方法：**

- `WithMetricType(metricType [MetricType](../MetricType.md))`

    设置索引的度量类型。

## 示例\{#example}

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
