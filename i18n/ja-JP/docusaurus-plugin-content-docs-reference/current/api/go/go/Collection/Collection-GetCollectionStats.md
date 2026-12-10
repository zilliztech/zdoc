---
title: "GetCollectionStats() | Go"
slug: /go/go/Collection-GetCollectionStats
sidebar_label: "GetCollectionStats()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、行数など、コレクションの統計情報を返します。 | Go"
type: docx
token: GdghdqEWhon4rpxH4HBcJUddnsf
sidebar_position: 18
keywords: 
  - セマンティック検索
  - 異常検知
  - Sentence Transformers
  - レコメンダーシステム
  - zilliz
  - zilliz cloud
  - クラウド
  - GetCollectionStats
  - gov230
displayed_sidebar: goSidebar

---

# GetCollectionStats()

この操作は、行数など、コレクションの統計情報を返します。

```go
func (c *Client) GetCollectionStats(ctx context.Context, opt GetCollectionOption) (map[string]string, error)
```

**ビルダーメソッド：**

- `NewGetCollectionStatsOption(collectionName string)`

     `GetCollectionStats()` のオプションを作成します。`collectionName` は、調査対象のコレクションを指定します。

**戻り値の型：**

*map[string]string, error*

**戻り値：**

統計情報のキーと値のペアを含むマップです。操作が失敗した場合は、エラーを返します。

**エラー処理：**

- **error**

    失敗の詳細については、`err != nil` を確認してください。

## 例\{#example}

```go
import (
	"context"
	"fmt"
	"log"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

milvusAddr := "YOUR_CLUSTER_ENDPOINT"

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: milvusAddr,
})
if err != nil {
	log.Fatal("failed to connect to milvus server: ", err.Error())
}
defer cli.Close(ctx)

stats, err := cli.GetCollectionStats(ctx, milvusclient.NewGetCollectionStatsOption("quick_setup"))
if err != nil {
	// handle error
}
fmt.Println(stats)
```
