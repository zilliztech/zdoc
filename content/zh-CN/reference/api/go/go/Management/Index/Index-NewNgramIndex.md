---
title: "NewNgramIndex() | Go"
slug: /go/go/Index-NewNgramIndex
sidebar_label: "NewNgramIndex()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会在文本字段上创建 n-gram 索引配置，将文本切分为由 minGram 和 maxGram 限定的重叠 n-gram，以进行子字符串匹配。 | Go"
type: docx
token: L4Trd2cEUoe8zQxtAb8cDNr7nkc
sidebar_position: 32
keywords: 
  - 视频去重
  - 视频相似性搜索
  - 向量检索
  - 音频相似性搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - NewNgramIndex
  - gov230
displayed_sidebar: goSidebar

---

# NewNgramIndex()

此函数会为 VARCHAR 字段和 JSON 路径创建 NGRAM 索引。通过为 [minGram, maxGram] 中的每个 n-gram 建立索引，它可以加速子字符串运算符，包括 LIKE 前缀、中缀和后缀匹配以及正则表达式匹配。

```go
func NewNgramIndex(minGram, maxGram int) Index
```

**参数：**

- **minGram**（*int*）

    n-gram 的最小长度。此项为必需项；服务器会拒绝缺少此值的 NGRAM 索引。

- **maxGram**（*int*）

    n-gram 的最大长度。此项为必需项；服务器会拒绝缺少此值的 NGRAM 索引。

**返回：**

*[Index](./Index-Index)*

索引配置实例。请通过索引选项将其传递给 `CreateIndex()`。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewNgramIndex(2, 4)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "text_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
