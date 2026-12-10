---
title: "NewTrieIndex() | Go"
slug: /go/go/Index-NewTrieIndex
sidebar_label: "NewTrieIndex()"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "この関数は、プレフィックスに基づく文字列フィールドのフィルタリングを効率的に行うための Trie インデックス設定を作成します。 | Go"
type: docx
token: MSFrdlGjaoh9zdxHuZqcf6VsnDw
sidebar_position: 26
keywords: 
  - Zilliz
  - Milvus ベクトルデータベース
  - Milvus DB
  - Milvus ベクトル DB
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - NewTrieIndex()
  - gov230
displayed_sidebar: goSidebar

---

# NewTrieIndex()

この関数は、文字列フィールド用の Trie インデックス設定を作成します。

```go
func NewTrieIndex() Index
```

**RETURNS:**

*[インデックス](./Index-Index)*

インデックス設定のインスタンスです。これを、インデックスオプションを介して `CreateIndex()` に渡します。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewTrieIndex()

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "string_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
