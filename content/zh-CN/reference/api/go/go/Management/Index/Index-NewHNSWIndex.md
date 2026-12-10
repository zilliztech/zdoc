---
title: "NewHNSWIndex() | Go"
slug: /go/go/Index-NewHNSWIndex
sidebar_label: "NewHNSWIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此函数用于为高召回率的向量搜索创建 HNSW（Hierarchical Navigable Small World）索引配置。 | Go"
type: origin
token: shared-Index-NewHNSWIndex
displayed_sidebar: goSidebar

---

# NewHNSWIndex()

此函数用于为高召回率的向量搜索创建 HNSW（Hierarchical Navigable Small World）索引配置。

```go
func NewHNSWIndex(metricType MetricType, m int, efConstruction int) Index
```

**参数：**

- **[metricType](./Management-MetricType)**（*[MetricType](./Management-MetricType)*）

    用于相似度搜索的距离度量类型（例如 Entity 的 entity.COSINE、Entity 的 entity.L2 和 Entity 的 entity.IP）。

- **m**（*int*）

    每个元素的双向链接数量。值越高，召回率越高，但内存占用也会增加。典型范围为 4 到 64。

- **efConstruction**（*int*）

    索引构建期间动态候选列表的大小。值越高，索引质量越好，但构建时间也会变长。典型范围为 8 到 512。

**返回：**

*[Index](./Index-Index)*

索引配置实例。通过索引选项将其传递给 `CreateIndex()`。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewHNSWIndex(entity.COSINE, 16, 200)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
