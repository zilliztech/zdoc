---
title: "ListRestoreSnapshotJobs() | Go"
slug: /go/go/Snapshot-ListRestoreSnapshotJobs
sidebar_label: "ListRestoreSnapshotJobs()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、すべてのスナップショット復元ジョブを一覧表示します。必要に応じて、コレクション名またはデータベース名でフィルタリングできます。 | Go"
type: docx
token: QrOmdt65AooKEkxVmNuc7qunnmf
sidebar_position: 6
keywords: 
  - Zilliz
  - milvus ベクトルデータベース
  - milvus データベース
  - milvus ベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - ListRestoreSnapshotJobs()
  - gov230
displayed_sidebar: goSidebar

---

# ListRestoreSnapshotJobs()

この操作は、すべてのスナップショット復元ジョブを一覧表示します。必要に応じて、コレクション名またはデータベース名でフィルタリングできます。

```go
func (c *Client) ListRestoreSnapshotJobs(ctx context.Context, opt ListRestoreSnapshotJobsOption, callOptions ...grpc.CallOption) ([]*milvuspb.RestoreSnapshotInfo, error)
```

## リクエスト構文\{#request-syntax}

```go
option := client.NewListRestoreSnapshotJobsOption().
    WithCollectionName(collectionName string).
    WithDbName(dbName string)

result, err := client.ListRestoreSnapshotJobs(option)
```

**ビルダーメソッド：**

- `WithCollectionName(collectionName string)`

    対象のコレクション名で復元ジョブをフィルタリングします。設定しない場合は、すべての復元ジョブが一覧表示されます。

- `WithDbName(dbName string)`

    データベース名を指定します。設定しない場合は、デフォルトのデータベースが使用されます。

**戻り値の型：**

*[]&ast;milvuspb.RestoreSnapshotInfo*, *error*

**戻り値：**

RestoreSnapshotInfo オブジェクトのリストです。各オブジェクトには、スナップショット復元ジョブの詳細が記録されます。

```go
type RestoreSnapshotInfo struct {
    JobId          int64
    SnapshotName   string
    DbName         string
    CollectionName string
    State          RestoreSnapshotState
    Progress       int64
    Reason         string
    StartTime      int64
    TimeCost       int64
}
```

**パラメーター：**

- **JobId** (*int64*)

    復元ジョブの ID です。

- **SnapshotName** (*string*)

    復元対象のスナップショット名です。

- **DbName** (*string*)

    対象のデータベース名です。

- **CollectionName** (*string*)

    対象のコレクション名です。

- **State** (*RestoreSnapshotState*)

    現在の状態です。有効な値は、*RestoreSnapshotNone*、*RestoreSnapshotPending*、*RestoreSnapshotExecuting*、*RestoreSnapshotCompleted*、*RestoreSnapshotFailed* です。

- **Progress** (*int64*)

    進捗の割合（0-100）です。

- **Reason** (*string*)

    ジョブが失敗した場合のエラー理由です。

- **StartTime** (*int64*)

    ミリ秒単位の開始タイムスタンプです。

- **TimeCost** (*int64*)

    ミリ秒単位の所要時間です。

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

option := milvusclient.NewListRestoreSnapshotJobsOption()

jobs, err := cli.ListRestoreSnapshotJobs(ctx, option)
if err != nil {
	// handle error
}

for _, job := range jobs {
	fmt.Printf("Job %d: %s -> %s (%s)\n", job.GetJobId(), job.GetSnapshotName(), job.GetCollectionName(), job.GetState())
}
```
