---
title: "RefreshLoad() | Go"
slug: /go/go/Management-RefreshLoad
sidebar_label: "RefreshLoad()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、新しく挿入されたデータを検索結果に含めるためにコレクションを再読み込みします。 | Go"
type: docx
token: Ava5d8VRjo9lM2x0fJccDqi5nHd
sidebar_position: 22
keywords: 
  - Zilliz データベース
  - 非構造化データ
  - ベクトルデータベース
  - IVF
  - zilliz
  - zilliz cloud
  - クラウド
  - RefreshLoad
  - gov230
displayed_sidebar: goSidebar

---

# RefreshLoad()

この操作は、新しく挿入されたデータを検索結果に含めるためにコレクションを再読み込みします。

```go
func (c *Client) RefreshLoad(ctx context.Context, option RefreshLoadOption, callOptions ...grpc.CallOption) (LoadTask, error)
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewRefreshLoadOption(collectionName)

result, err := client.RefreshLoad(ctx, option)
```

**パラメーター:**

- **collectionName** (*string*)

    対象コレクションの名前です。

**戻り値の型:**

*LoadTask, error*

**戻り値:**

LoadCollection/LoadPartitions. によって返される非同期タスクです。ロードが完了するまでブロックするには、Await() を呼び出します。

```go
type LoadTask struct {
    // contains unexported task state
}
```

**メソッド:**

- `Await(ctx context.Context) error`

    非同期操作が完了するか、コンテキストがキャンセルされるまでブロックします。操作が失敗した場合は、エラーを返します。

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

collectionName := `customized_setup_1`

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: milvusAddr,
})
if err != nil {
	// handle err
}

loadTask, err := cli.RefreshLoad(ctx, milvusclient.NewRefreshLoadOption(collectionName))
if err != nil {
	// handle err
}
err = loadTask.Await(ctx)
if err != nil {
	// handler err
}
```
