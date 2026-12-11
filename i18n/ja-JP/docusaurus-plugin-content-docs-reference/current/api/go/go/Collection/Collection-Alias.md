---
title: "エイリアス | Go"
slug: /go/go/Collection-Alias
sidebar_label: "エイリアス"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "関連付けられたデータベース名とコレクション名を持つコレクションエイリアスを表します。 | Go"
type: docx
token: GwIxdz90jojeBNx965VcTJHnnFd
sidebar_position: 2
keywords: 
  - Chroma ベクトルデータベース
  - NLP 検索
  - LLM ハルシネーション
  - マルチモーダル検索
  - zilliz
  - zilliz cloud
  - クラウド
  - エイリアス
  - gov230
displayed_sidebar: goSidebar

---

# エイリアス

関連付けられたデータベース名とコレクション名を持つコレクションエイリアスを表します。

```go
type Alias struct {
    DbName string
    Alias string
    CollectionName string
}
```

**パラメーター:**

- **DbName**（*string*）

    関連付けられたデータベースの名前です。

- **Alias**（*string*）

    エイリアス名です。

- **CollectionName**（*string*）

    関連付けられたコレクションの名前です。

## 例\{#example}

エイリアスの使用例を示します。

```go
import (
	"context"
	"fmt"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: "YOUR_CLUSTER_ENDPOINT",
})
if err != nil {
	// handle error
}
defer cli.Close(ctx)

alias, err := cli.DescribeAlias(ctx, milvusclient.NewDescribeAliasOption("bob"))
if err != nil {
	// handle error
}
fmt.Println(alias.Alias, alias.CollectionName)
```
