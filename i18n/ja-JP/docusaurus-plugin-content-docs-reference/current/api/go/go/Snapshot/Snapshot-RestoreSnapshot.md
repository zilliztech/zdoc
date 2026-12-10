---
title: "RestoreSnapshot() | Go"
slug: /go/go/Snapshot-RestoreSnapshot
sidebar_label: "RestoreSnapshot()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、スナップショットをターゲットコレクションに復元します。復元は非同期で実行されます。進捗状況を監視するには、`GetRestoreSnapshotState()` を使用してください。 | Go"
type: docx
token: DrQidTj6koNKBkxHi4NcAxBfnDd
sidebar_position: 10
keywords: 
  - AI エージェント
  - セマンティック検索
  - 異常検出
  - Sentence Transformers
  - zilliz
  - zilliz cloud
  - クラウド
  - RestoreSnapshot()
  - gov230
displayed_sidebar: goSidebar

---

# RestoreSnapshot()

この操作は、スナップショットをターゲットコレクションに復元します。復元は非同期で実行されます。進捗状況を監視するには、`GetRestoreSnapshotState()` を使用してください。

```go
func (c *Client) RestoreSnapshot(ctx context.Context, opt RestoreSnapshotOption, callOptions ...grpc.CallOption) (int64, error)
```

## リクエスト構文\{#request-syntax}

```go
option := client.NewRestoreSnapshotOption(snapshotName, collectionName, targetCollectionName).
    WithDbName(dbName string).
    WithTargetDbName(targetDbName string)

jobID, err := client.RestoreSnapshot(option)
```

**パラメーター:**

- **snapshotName** (*string*)

    復元するスナップショットの名前です。

- **collectionName** (*string*)

    スナップショットの取得元であるソースコレクションの名前です。

- **targetCollectionName** (*string*)

    復元後のコレクションの名前です。ソースコレクション名とは異なる必要があります。

**ビルダーメソッド:**

- `WithDbName(dbName string)`

    ソースデータベース名を設定します。設定しない場合は、デフォルトのデータベースが使用されます。

- `WithTargetDbName(targetDbName string)`

    復元後のコレクションのターゲットデータベース名を設定します。設定しない場合は、ソースデータベースが使用されます。

**戻り値の型:**

*int64, error*

**戻り値:**

復元ジョブ ID です。この ID を `GetRestoreSnapshotState()` と共に使用して、復元の進捗状況を追跡します。スナップショットが存在しない場合、または操作に失敗した場合は、エラーが返されます。

**エラー処理:**

- **error**

    失敗の詳細を確認するには、err != nil をチェックします。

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

option := milvusclient.NewRestoreSnapshotOption("backup_20260418", "my_collection", "restored_collection")

jobID, err := cli.RestoreSnapshot(ctx, option)
if err != nil {
	// handle error
}

fmt.Printf("Restore job started: %d\n", jobID)
```
