---
title: "NewNgramIndex() | Go"
slug: /go/go/Index-NewNgramIndex
sidebar_label: "NewNgramIndex()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "この操作では、テキストフィールド上に n-gram インデックス構成を作成し、部分文字列の照合のために、テキストを minGram と maxGram で制限された重複する n-gram にトークン化します。 | Go"
type: docx
token: L4Trd2cEUoe8zQxtAb8cDNr7nkc
sidebar_position: 32
keywords: 
  - 動画の重複排除
  - 動画の類似検索
  - ベクトル検索
  - 音声の類似検索
  - zilliz
  - zilliz cloud
  - クラウド
  - NewNgramIndex
  - gov230
displayed_sidebar: goSidebar

---

# NewNgramIndex()

この関数は、VARCHAR フィールドと JSON パスに対して NGRAM インデックスを作成します。[minGram, maxGram] 内のすべての n-gram にインデックスを付けることで、LIKE の前方一致、中間一致、後方一致、および正規表現一致などの部分文字列演算子を高速化します。

```go
func NewNgramIndex(minGram, maxGram int) Index
```

**パラメーター:**

- **minGram**（*int*）

    n-gram の最小長です。必須です。これを省略した NGRAM インデックスはサーバーによって拒否されます。

- **maxGram**（*int*）

    n-gram の最大長です。必須です。これを省略した NGRAM インデックスはサーバーによって拒否されます。

**戻り値:**

*[インデックス](./Index-Index)*

インデックス構成のインスタンスです。インデックスオプションを介して、これを `CreateIndex()` に渡します。

## 例\{#example}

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
