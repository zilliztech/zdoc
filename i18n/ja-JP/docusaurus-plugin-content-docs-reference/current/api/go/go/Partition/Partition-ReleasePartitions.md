---
title: "ReleasePartitions() | Go"
slug: /go/go/Partition-ReleasePartitions
sidebar_label: "ReleasePartitions()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、メモリにロードされた 1 つ以上のパーティションを解放します。 | Go"
type: docx
token: YIQXdQUHwovep5xVGz2cgusdnXe
sidebar_position: 24
keywords: 
  - ベクトル類似検索
  - 近似最近傍検索
  - DiskANN
  - スパースベクトル
  - zilliz
  - zilliz cloud
  - クラウド
  - ReleasePartitions
  - gov230
displayed_sidebar: goSidebar

---

# ReleasePartitions()

この操作は、メモリにロードされた 1 つ以上のパーティションを解放します。

```go
func (c *Client) ReleasePartitions(ctx context.Context, option ReleasePartitionsOption, callOptions ...grpc.CallOption) error
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewReleasePartitionsOptions(collectionName, partitionNames...)

err := client.ReleasePartitions(ctx, option)
```

**パラメーター：**

- **option** (*ReleasePartitionsOption*)

    パーティションを解放するためのオプションです。`NewReleasePartitionsOptions` を使用して構築します。

**ビルダーメソッド：**

- `NewReleasePartitionsOptions(collectionName string, partitionNames ...string)`

    パーティションを解放するためのオプションを作成します。`collectionName` はコレクションを指定し、`partitionNames` は解放するパーティションを列挙します。

**戻り値の型：**

*error*

**戻り値：**

パーティションが解放された後、nil を返します。操作が失敗した場合は、エラーを返します。

**エラー処理：**

- **error**

    リクエストの構築または RPC が失敗します。失敗の詳細については、`err != nil` を確認してください。

## 例\{#example}

```go
import (
	"context"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{Address: "YOUR_CLUSTER_ENDPOINT"})
if err != nil {
	// handle error
}
defer cli.Close(ctx)

err = cli.ReleasePartitions(ctx, milvusclient.NewReleasePartitionsOptions("books", "chunk_1", "chunk_2"))
if err != nil {
	// handle error
}
```
