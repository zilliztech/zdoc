---
title: "LoadPartitions() | Go"
slug: /go/go/Management-LoadPartitions
sidebar_label: "LoadPartitions()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、コレクションの特定のパーティションをメモリにロードします。 | Go"
type: docx
token: R4nBdOWqtoi6rGx2r4ccEkQ7nl3
sidebar_position: 18
keywords: 
  - Pinecone 対 Milvus
  - Chroma 対 Milvus
  - Annoy ベクトル検索
  - milvus
  - zilliz
  - Zilliz Cloud
  - cloud
  - LoadPartitions
  - gov230
displayed_sidebar: goSidebar

---

# LoadPartitions()

この操作では、コレクションの特定のパーティションをメモリにロードします。

```go
func (c *Client) LoadPartitions(ctx context.Context, option LoadPartitionsOption, callOptions ...grpc.CallOption) (LoadTask, error)
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewLoadPartitionsOption(collectionName, partitionsNames).
    WithReplica(num).
    WithResourceGroup(resourceGroups).
    WithLoadFields(loadFields).
    WithSkipLoadDynamicField(skipFlag).
    WithRefresh(isRefresh)

result, err := client.LoadPartitions(ctx, option)
```

**パラメーター:**

- **collectionName** (*string*)

    対象コレクションの名前。

- **partitionsNames** (*...string*)

    パーティション名。

**ビルダーメソッド:**

- `WithReplica(num int)`

    操作のレプリカを設定します。

- `WithResourceGroup(resourceGroups ...string)`

    操作のリソースグループを設定します。

- `WithLoadFields(loadFields ...string)`

    メモリにロードするフィールドを指定します。

- `WithSkipLoadDynamicField(skipFlag bool)`

    操作で動的フィールドのロードをスキップするように設定します。

- `WithRefresh(isRefresh bool)`

    新しく挿入されたデータを再ロードするためのリフレッシュモードを有効にします。

**戻り値の型:**

*LoadTask, error*

**戻り値:**

非同期タスクは LoadCollection/LoadPartitions. によって返されます。ロードが完了するまでブロックするには、Await() を呼び出します。

```go
type LoadTask struct {
    // contains unexported task state
}
```

**メソッド:**

- `Await(ctx context.Context) error`

    非同期操作が完了するか、コンテキストがキャンセルされるまでブロックします。操作に失敗した場合は、エラーを返します。

**エラーハンドリング:**

- **error**

    失敗の詳細を確認するには、`err != nil` をチェックします。

## 例\{#example}

```go
import (
	"context"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

milvusAddr := "YOUR_CLUSTER_ENDPOINT"

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: milvusAddr,
})
if err != nil {
	// handle error
}

defer cli.Close(ctx)

task, err := cli.LoadPartitions(ctx, milvusclient.NewLoadPartitionsOption("quick_setup", "partitionA"))

// sync wait collection to be loaded
err = task.Await(ctx)
if err != nil {
	// handle error
}
```
