---
title: "NewDiskANNIndex() | Go"
slug: /go/go/Index-NewDiskANNIndex
sidebar_label: "NewDiskANNIndex()"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "此函数创建 DiskANN 索引配置，用于在大规模数据集上执行基于磁盘的近似最近邻搜索。 | Go"
type: docx
token: HWG7dWY6XoKyapx5L5Mc69kLnld
sidebar_position: 6
keywords: 
  - 多模态搜索
  - 向量搜索算法
  - 问答系统
  - LLM 作为评判者
  - Zilliz
  - Zilliz Cloud
  - 云
  - NewDiskANNIndex()
  - gov230
displayed_sidebar: goSidebar

---

# NewDiskANNIndex()

此函数创建 DiskANN 索引配置，用于在大规模数据集上对 Entity 进行基于磁盘的近似最近邻搜索。

```go
func NewDiskANNIndex(metricType MetricType) Index
```

**参数：**

- **[metricType](./Management-MetricType)** （*[MetricType](./Management-MetricType)*）

    用于 Entity 相似性搜索的距离度量类型（例如 Entity 常量 entity.COSINE、entity.L2 和 entity.IP）。

**返回：**

*[Index](./Index-Index)*

一个索引配置实例。通过索引选项将此实例传递给 `CreateIndex()`。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewDiskANNIndex(entity.COSINE)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
