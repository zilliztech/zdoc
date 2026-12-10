---
title: "GetRestoreSnapshotState() | Go"
slug: /go/go/Snapshot-GetRestoreSnapshotState
sidebar_label: "GetRestoreSnapshotState()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、非同期のスナップショットリストアジョブのステータスと進行状況を照会します。 | Go"
type: docx
token: SxMgdp3ThoMYHaxkKtKc9EWvnZd
sidebar_position: 5
keywords: 
  - ベクトルデータベースとは
  - ベクトルデータベースとは何か
  - ベクトルデータベースの比較
  - Faiss
  - zilliz
  - zilliz cloud
  - クラウド
  - GetRestoreSnapshotState()
  - gov230
displayed_sidebar: goSidebar

---

# GetRestoreSnapshotState()

この操作は、非同期のスナップショットリストアジョブのステータスと進行状況を照会します。

```go
func (c *Client) GetRestoreSnapshotState(ctx context.Context, opt GetRestoreSnapshotStateOption, callOptions ...grpc.CallOption) (*milvuspb.RestoreSnapshotInfo, error)
```

## リクエスト構文\{#request-syntax}

```go
option := client.NewGetRestoreSnapshotStateOption(jobID)

result, err := client.GetRestoreSnapshotState(option)
```

**パラメーター:**

- **JobId** (*int64*)

    `RestoreSnapshot()` によって返されるジョブ ID です。

**戻り値の型:**

*milvuspb.RestoreSnapshotInfo, error*

**戻り値:**

指定したスナップショットリストアジョブの詳細を記録する RestoreSnapshotInfo オブジェクトです。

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

**パラメーター:**

- **jobID** (*int64*)

    リストアジョブの ID です。

- **SnapshotName** (*string*)

    リストア対象のスナップショット名です。

- **DbName** (*string*)

    対象データベースの名前です。

- **CollectionName** (*string*)

    対象コレクションの名前です。

- **State** (*RestoreSnapshotState*)

    現在の状態です。指定できる値は、*RestoreSnapshotNone*、*RestoreSnapshotPending*、*RestoreSnapshotExecuting*、*RestoreSnapshotCompleted*、*RestoreSnapshotFailed* です。

- **Progress** (*int64*)

    進捗率（0〜100）です。

- **Reason** (*string*)

    ジョブが失敗した場合のエラー理由です。

- **StartTime** (*int64*)

    開始タイムスタンプ（ミリ秒）です。

- **TimeCost** (*int64*)

    所要時間（ミリ秒）です。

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

option := milvusclient.NewGetRestoreSnapshotStateOption(12345)

info, err := cli.GetRestoreSnapshotState(ctx, option)
if err != nil {
	// handle error
}

fmt.Println(info.GetState())
fmt.Println(info.GetProgress())
```
