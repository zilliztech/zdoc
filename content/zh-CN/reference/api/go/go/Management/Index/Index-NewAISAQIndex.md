---
title: "NewAISAQIndex() | Go"
slug: /go/go/Index-NewAISAQIndex
sidebar_label: "NewAISAQIndex()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作为向量字段创建 AISAQ 索引配置。AISAQ 将倒排文件组织与乘积量化辅助存储分层结合；您可以通过其构建器方法进行调整。 | Go"
type: docx
token: DIoqdCpn0o0y2sxi2QtcIGsynbc
sidebar_position: 27
keywords: 
  - 什么是 Milvus
  - Milvus Database
  - Milvus Lite
  - Milvus 基准测试
  - Zilliz
  - Zilliz Cloud
  - 云
  - NewAISAQIndex
  - gov230
displayed_sidebar: goSidebar

---

# NewAISAQIndex()

此函数用于创建 AISAQ 索引配置。AISAQ 是一种 DiskANN 变体，它将乘积量化编码与图内联存储，以减少每次跳转的随机读取次数。

```go
func NewAISAQIndex(metricType MetricType) *aisaqIndex
```

**参数：**

- **[metricType](./Management-MetricType)** （*[MetricType](./Management-MetricType)*）

    用于相似度搜索的距离度量类型（例如，Entity.COSINE、Entity.L2 和 Entity.IP）。

**返回值：**

*[Index](./Index-Index)*

一个索引配置实例。通过索引选项将其传递给 `CreateIndex()`。每个构建参数都有服务端默认值，因此其余参数可通过 `With*` 方法选择启用。

**构建器方法：**

- `WithInlinePQ(inlinePQ int) *aisaqIndex`

    设置节点中内联存储的压缩向量数量。该值受图的最大度数限制；取值范围为 [0, 2048]。

- `WithPQCacheSize(bytes int) *aisaqIndex`

    设置压缩向量缓存的大小，单位为字节。

- `WithRearrange(rearrange bool) *aisaqIndex`

    启用压缩向量重排序搜索优化。

- `WithPQReadIOEngine(engine string) *aisaqIndex`

    选择用于读取 PQ 向量的 IO 引擎，可选值为 "aio"（服务端默认值）或 "uring"。

- `WithNumEntryPoints(numEntryPoints int) *aisaqIndex`

    设置构建图时生成并存储的入口点数量。这是构建参数，而非每次搜索时可调的参数。

- `WithPQReadPageCacheSize(bytes int) *aisaqIndex`

    设置每个线程的读取页缓存大小，单位为字节。该设置在构建和搜索时均生效。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewAISAQIndex(entity.COSINE)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
