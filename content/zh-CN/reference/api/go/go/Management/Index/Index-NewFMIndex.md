---
title: "NewFMIndex() | Go"
slug: /go/go/Index-NewFMIndex
sidebar_label: "NewFMIndex()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会创建 FM-index 配置，用于对大型文本 Collection 进行全文搜索。 | Go"
type: docx
token: Ssc4diNLwoorWTxbH6ecs2ZenAd
sidebar_position: 28
keywords: 
  - Milvus 开源
  - Milvus 工作原理
  - Zilliz 向量 Database
  - Zilliz Database
  - zilliz
  - Zilliz Cloud
  - 云
  - NewFMIndex
  - gov230
displayed_sidebar: goSidebar

---

# NewFMIndex()

此函数会创建 FM-index 标量索引：一种针对 VARCHAR 的精确字节级子字符串索引，可应答锚定的 LIKE 查询（前缀、中缀和后缀），且无需重新检查候选项。

```go
func NewFMIndex() *FMIndex
```

**返回：**

*[Index](./Index-Index)*

一个索引配置实例。通过索引选项将其传递给 `CreateIndex()`。两个构建参数均为可选；如果不设置它们，将采用服务器默认值。

**构建器方法：**

- `WithIndexName(name string) *FMIndex`

    设置索引的名称。

- `WithSaSampleRate(rate int) *FMIndex`

    设置后缀数组采样率，在索引大小与定位延迟之间进行权衡（它不影响仅计数查询）。该值必须位于 [4, 256] 范围内；服务器默认值为 8。

- `WithBlockBytes(blockBytes int) *FMIndex`

    设置 rank 目录的块粒度（以字节为单位）。该值必须是 [8, 128] 范围内的 2 的幂；服务器默认值为 64。较大的块可在不产生吞吐量开销的情况下缩小常驻目录，最高约 64。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewFMIndex()

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "text_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
