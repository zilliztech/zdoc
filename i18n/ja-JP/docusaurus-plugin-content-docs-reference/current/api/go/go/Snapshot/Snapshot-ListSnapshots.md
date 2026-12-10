---
title: "ListSnapshots() | Go"
slug: /go/go/Snapshot-ListSnapshots
sidebar_label: "ListSnapshots()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、指定されたコレクションのすべてのスナップショット名を一覧表示します。 | Go"
type: docx
token: Bs3OdQ56zohZEbx9KaHcInM4nHh
sidebar_position: 7
keywords: 
  - 自然言語検索
  - 類似検索
  - マルチモーダル RAG
  - LLM ハルシネーション
  - zilliz
  - zilliz cloud
  - クラウド
  - ListSnapshots()
  - gov230
displayed_sidebar: goSidebar

---

# ListSnapshots()

この操作は、指定されたコレクションのすべてのスナップショット名を一覧表示します。

```go
func (c *Client) ListSnapshots(ctx context.Context, opt ListSnapshotsOption, callOptions ...grpc.CallOption) ([]string, error)
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewListSnapshotsOption(collectionName).
    WithDbName(dbName)

result, err := cli.ListSnapshots(ctx, option)
```

**パラメーター：**

- **collectionName** (*string*)

    対象コレクションの名前です。

**ビルダーメソッド：**

- `WithCollectionName(collectionName string)`

    対象コレクションの名前を設定します。

- `WithDbName(dbName string)`

    データベース名を設定します。設定しない場合は、デフォルトのデータベースが使用されます。

**戻り値の型：**

*[]string, error*

**戻り値：**

スナップショット名のリストです。操作に失敗した場合は、エラーを返します。

**エラー処理：**

- **error**

    失敗の詳細については、err != nil を確認してください。

## 例\{#example}

```go
import (
	"log"
	"context"
	"fmt"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

milvusAddr := "YOUR_CLUSTER_ENDPOINT"

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: milvusAddr,
})
if err != nil {
	log.Fatal(err)
}

defer cli.Close(ctx)

option := milvusclient.NewListSnapshotsOption("my_collection")

snapshots, err := cli.ListSnapshots(ctx, option)
if err != nil {
	// handle error
}

fmt.Println(snapshots)
```
