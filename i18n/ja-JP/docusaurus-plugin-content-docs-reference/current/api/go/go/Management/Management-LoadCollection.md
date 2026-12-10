---
title: "LoadCollection() | Go"
slug: /go/go/Management-LoadCollection
sidebar_label: "LoadCollection()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、検索およびクエリ操作のためにコレクションをメモリに読み込みます。 | Go"
type: docx
token: RGDUdquTToKBJJxdGwlcltJYncd
sidebar_position: 17
keywords: 
  - ベクトルデータベースの例
  - RAG ベクトルデータベース
  - ベクトルデータベースとは
  - ベクトルデータベースとは何か
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - LoadCollection
  - gov230
displayed_sidebar: goSidebar

---

# LoadCollection()

この操作は、検索およびクエリ操作のためにコレクションをメモリに読み込みます。

```go
func (c *Client) LoadCollection(ctx context.Context, option LoadCollectionOption, callOptions ...grpc.CallOption) (LoadTask, error)
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewLoadCollectionOption(collectionName).
    WithReplica(num).
    WithResourceGroup(resourceGroups).
    WithLoadFields(loadFields).
    WithSkipLoadDynamicField(skipFlag).
    WithRefresh(isRefresh)

result, err := client.LoadCollection(ctx, option)
```

**パラメーター:**

- **collectionName** (*string*)

    対象コレクションの名前です。

**ビルダーメソッド:**

- `WithReplica(num int)`

    操作のレプリカを設定します。

- `WithResourceGroup(resourceGroups ...string)`

    操作のリソースグループを設定します。

- `WithLoadFields(loadFields ...string)`

    メモリに読み込むフィールドを指定します。

- `WithSkipLoadDynamicField(skipFlag bool)`

    操作でダイナミックフィールドの読み込みをスキップするかどうかを設定します。

- `WithRefresh(isRefresh bool)`

    新しく挿入されたデータを再読み込みするためのリフレッシュモードを有効にします。

**戻り値の型:**

*LoadTask, error*

**戻り値:**

LoadCollection/LoadPartitions. によって返される非同期タスクです。読み込みが完了するまでブロックするには、Await() を呼び出します。

```go
type LoadTask struct {
    // contains unexported task state
}
```

**メソッド:**

- `Await(ctx context.Context) error`

    非同期操作が完了するか、コンテキストがキャンセルされるまでブロックします。操作が失敗した場合、エラーを返します。

**エラー処理:**

- **error**

    失敗の詳細については、`err != nil` を確認してください。

## 例\{#example}

```go
import (
	"context"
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

loadTask, err := cli.LoadCollection(ctx, milvusclient.NewLoadCollectionOption("customized_setup_1"))
if err != nil {
	// handle error
}

// sync wait collection to be loaded
err = loadTask.Await(ctx)
if err != nil {
	// handle error
}
```
