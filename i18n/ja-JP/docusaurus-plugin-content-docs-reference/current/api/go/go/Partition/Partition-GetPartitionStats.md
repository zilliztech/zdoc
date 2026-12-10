---
title: "GetPartitionStats() | Go"
slug: /go/go/Partition-GetPartitionStats
sidebar_label: "GetPartitionStats()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、指定したパーティションの統計情報（行数など）を返します。 | Go"
type: docx
token: A8PWdL2x4oQcVXxq6aNc3AAwnEh
sidebar_position: 3
keywords: 
  - LLM 評価
  - スパースとデンス
  - デンスベクトル
  - Hierarchical Navigable Small Worlds
  - zilliz
  - zilliz cloud
  - クラウド
  - GetPartitionStats
  - gov230
displayed_sidebar: goSidebar

---

# GetPartitionStats()

この操作は、指定したパーティションの統計情報（行数など）を返します。

```go
func (c *Client) GetPartitionStats(ctx context.Context, opt GetPartitionStatsOption, callOptions ...grpc.CallOption) (map[string]string, error)
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewGetPartitionStatsOption(collectionName, partitionName)

result, err := client.GetPartitionStats(ctx, option)
```

**パラメーター：**

- **option** (*GetPartitionStatsOption*)

    パーティションの統計情報を取得するためのオプションです。構築には `NewGetPartitionStatsOption` を使用します。

**ビルダーメソッド：**

- `NewGetPartitionStatsOption(collectionName string, partitionName string)`

    パーティションの統計情報を取得するためのオプションを作成します。`collectionName` はコレクションを指定し、`partitionName` はパーティションを指定します。

**戻り値の型：**

*map[string]string, error*

**戻り値：**

パーティションの統計情報のキーと値のペアを含むマップです。操作に失敗した場合はエラーを返します。

**エラーハンドリング：**

- **error**

    失敗の詳細については、`err != nil` を確認してください。

## 例\{#example}

```go
import (
	"context"
	"fmt"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{Address: "YOUR_CLUSTER_ENDPOINT"})
if err != nil {
	// handle error
}
defer cli.Close(ctx)

result, err := cli.GetPartitionStats(ctx, milvusclient.NewGetPartitionStatsOption("books", "chunk_1"))
if err != nil {
	// handle error
}
fmt.Println(result)
```
