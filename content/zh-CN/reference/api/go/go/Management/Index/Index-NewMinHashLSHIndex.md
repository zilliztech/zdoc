---
title: "NewMinHashLSHIndex() | Go"
slug: /go/go/Index-NewMinHashLSHIndex
sidebar_label: "NewMinHashLSHIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此函数使用局部敏感哈希为集合相似度搜索创建 MinHash LSH 索引配置。 | Go"
type: origin
token: shared-Index-NewMinHashLSHIndex
displayed_sidebar: goSidebar

---

# NewMinHashLSHIndex()

此函数使用局部敏感哈希为集合相似度搜索创建 MinHash LSH 索引配置。

```go
func NewMinHashLSHIndex(metricType entity.MetricType, lshBand int) *minhashLSHIndex
```

**参数：**

- **[metricType](./Management-MetricType)**（*[Entity.MetricType](./Management-MetricType)*）

    用于相似性搜索的距离度量类型（例如 Entity.COSINE、Entity.L2 和 Entity.IP）。

- **lshBand**（*int*）

    用于基于 MinHash 的相似性搜索的 LSH band 数量。

**返回：**

*[Index](./Index-Index)*

索引配置实例。请通过索引选项将其传递给 `CreateIndex()`。

**构建器方法：**

- `WithElementBitWidth(elementBitWidth int)`

    设置哈希元素的位宽。

- `WithLSHCodeInMem(lshCodeInMem int)`

    设置内存中保留的 LSH 哈希码数量。

- `WithRawData(withRawData bool)`

    设置是否存储原始数据以用于精排重排。

- `WithBloomFilterFalsePositiveProb(fpProb float64)`

    设置布隆过滤器的目标误判率。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewMinHashLSHIndex(entity.COSINE, 10)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
