---
title: "Flush() | Go"
slug: /go/go/Management-Flush
sidebar_label: "Flush()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、挿入されたすべてのデータを永続ストレージにフラッシュし、データの耐久性を確保します。 | Go"
type: docx
token: JhQ6djjqiocqgYxLmQOcdgQqnJb
sidebar_position: 9
keywords: 
  - NLP 検索
  - LLM のハルシネーション
  - マルチモーダル検索
  - ベクトル検索アルゴリズム
  - zilliz
  - zilliz cloud
  - cloud
  - Flush
  - gov230
displayed_sidebar: goSidebar

---

# Flush()

この操作では、挿入されたすべてのデータを永続ストレージにフラッシュし、データの耐久性を確保します。

```go
func (c *Client) Flush(ctx context.Context, option FlushOption, callOptions ...grpc.CallOption) (*FlushTask, error)
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewFlushOption(collName)

result, err := client.Flush(ctx, option)
```

**パラメーター:**

- **collName** (*string*)

    コレクション名です。

**戻り値の型:**

*FlushTask, error*

**戻り値:**

Flush によって返される非同期タスクです。フラッシュが完了するまでブロックするには、Await() を呼び出します。

```go
type FlushTask struct {
    // contains unexported task state
}
```

**メソッド:**

- `Await(ctx context.Context) error`

    非同期操作が完了するか、コンテキストがキャンセルされるまでブロックします。操作が失敗した場合は、エラーを返します。

- `GetFlushStats() segIDs []int64, flushSegIDs []int64, flushTs uint64, channelCheckpoints map[string]*msgpb.MsgPosition`

    セグメント ID とフラッシュのタイムスタンプを含む、フラッシュ統計を返します。

**エラー処理:**

- **error**

    失敗の詳細については、`err != nil` を確認してください。

## 例\{#example}

```go
import (
	"context"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: milvusAddr,
})
if err != nil {
	// handle err
}

collectionName := `customized_setup_1`

task, err := cli.Flush(ctx, milvusclient.NewFlushOption(collectionName))
if err != nil {
	// handle err
}

err = task.Await(ctx)
if err != nil {
	// handle err
}
```
