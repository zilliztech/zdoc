---
title: "NewAutoIndex() | Go"
slug: /go/go/Index-NewAutoIndex
sidebar_label: "NewAutoIndex()"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "此函数创建一个 AUTOINDEX 配置，该配置会根据数据特征自动选择最佳索引算法。 | Go"
type: docx
token: GDYxdLJ9HopKQoxJqknckyI1neb
sidebar_position: 2
keywords: 
  - 混合向量搜索
  - 视频去重
  - 视频相似度搜索
  - 向量检索
  - zilliz
  - zilliz cloud
  - 云
  - NewAutoIndex()
  - gov230
displayed_sidebar: goSidebar

---

# NewAutoIndex()

此函数创建一个 AUTOINDEX 配置，该配置会根据数据特征自动选择最佳索引算法。

```go
func NewAutoIndex(metricType MetricType) Index
```

**参数：**

- **[metricType](./Management-MetricType)** （*[MetricType](./Management-MetricType)*）

    用于相似度搜索的距离度量类型（例如 Entity.COSINE、Entity.L2 和 Entity.IP）。

**返回：**

*[Index](./Index-Index)*

索引配置实例。请通过索引选项将其传递给 `CreateIndex()`。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewAutoIndex(entity.COSINE)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
