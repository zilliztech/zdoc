---
title: "CreateSnapshot() | Go"
slug: /go/go/Snapshot-CreateSnapshot
sidebar_label: "CreateSnapshot()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、コレクションの特定時点のスナップショットを作成します。スナップショットは、災害復旧や移行のためにコレクションデータとメタデータをバックアップする際に使用します。 | Go"
type: docx
token: QFxmdtUNVoy071xXO8Acvkdpnse
sidebar_position: 1
keywords: 
  - Milvus データベース
  - Milvus ベクトルデータベース
  - Zilliz Cloud
  - Milvus とは
  - zilliz
  - zilliz cloud
  - クラウド
  - CreateSnapshot()
  - gov230
displayed_sidebar: goSidebar

---

# CreateSnapshot()

この操作では、コレクションの特定時点のスナップショットを作成します。スナップショットは、災害復旧や移行のためにコレクションデータとメタデータをバックアップする際に使用します。

```go
func (c *Client) CreateSnapshot(ctx context.Context, opt CreateSnapshotOption, callOptions ...grpc.CallOption) error
```

## リクエスト構文\{#request-syntax}

```go
option := client.NewCreateSnapshotOption(snapshotName, collectionName).
    WithDescription(description string).
    WithDbName(dbName string)

err := client.CreateSnapshot(option)
```

**パラメーター:**

- **snapshotName** (*string*)

    作成するスナップショットの名前です。コレクション内で一意である必要があります。

- **collectionName** (*string*)

    スナップショットを作成するコレクションの名前です。

**ビルダーメソッド:**

- `WithDescription(description string)`

    スナップショットの任意の説明（人間が読める形式）を設定します。

- `WithDbName(dbName string)`

    データベース名を設定します。設定しない場合は、デフォルトのデータベースが使用されます。

**戻り値の型:**

*error*

**戻り値:**

成功時は nil を返します。コレクションが存在しない場合、スナップショット名がすでに使用されている場合、またはその他の理由で操作が失敗した場合は、エラーを返します。

**エラー処理:**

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

option := milvusclient.NewCreateSnapshotOption("backup_20260418", "my_collection").
	WithDescription("Daily backup before schema change")

err = cli.CreateSnapshot(ctx, option)
if err != nil {
	// handle error
}

fmt.Println("Snapshot created successfully")
```
