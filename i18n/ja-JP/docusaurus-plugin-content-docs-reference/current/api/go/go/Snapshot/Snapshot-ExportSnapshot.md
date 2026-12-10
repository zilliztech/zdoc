---
title: "ExportSnapshot() | Go"
slug: /go/go/Snapshot-ExportSnapshot
sidebar_label: "ExportSnapshot()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、スナップショットをオブジェクトストレージにエクスポートします。エクスポートは非同期で実行されるため、進捗状況を監視するには `GetExportSnapshotState()` を使用してください。 | Go"
type: origin
token: shared-Snapshot-ExportSnapshot
displayed_sidebar: goSidebar

---

# ExportSnapshot()

この操作は、スナップショットをオブジェクトストレージにエクスポートします。エクスポートは非同期で実行されるため、進捗状況を監視するには `GetExportSnapshotState()` を使用してください。

```go
func (c *Client) ExportSnapshot(ctx context.Context, opt ExportSnapshotOption, callOptions ...grpc.CallOption) (int64, error)
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewExportSnapshotOption(name, collectionName, targetS3Path).
    WithDbName(dbName).
    WithExternalSpec(externalSpec).
    WithRequestTimeout(timeout)

jobID, err := cli.ExportSnapshot(ctx, option)
```

**パラメーター：**

- **name** (*string*)

    エクスポートするスナップショットの名前です。

- **collectionName** (*string*)

    スナップショットの取得元であるコレクションの名前です。

- **targetS3Path** (*string*)

    スナップショットデータのエクスポート先となるオブジェクトストレージのパスです。

**ビルダーメソッド：**

- `NewExportSnapshotOption(name string, collectionName string, targetS3Path string)`

    スナップショットをエクスポートするための新しいオプションを作成します。

- `WithDbName(dbName string)`

    コレクションのデータベース名を設定します。

- `WithExternalSpec(externalSpec string)`

    エクスポートに使用する外部ストレージの仕様（カスタムエンドポイントの認証情報など）を設定します。

- `WithRequestTimeout(timeout time.Duration)`

    エクスポートリクエストのタイムアウトを設定します。デフォルト：`120 * time.Second`。

**戻り値の型：**

*int64, error*

**戻り値：**

成功した場合は、エクスポートジョブの ID を返します。この ID を `GetExportSnapshotState()` で使用して、エクスポートの進捗状況を追跡してください。操作が失敗した場合は、エラーを返します。

**エラーハンドリング：**

- **error**

    失敗の詳細については、`err != nil` を確認してください。

## 例\{#example}

```go
import (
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
	// handle error
}

defer cli.Close(ctx)

jobID, err := cli.ExportSnapshot(ctx, milvusclient.NewExportSnapshotOption("my_snapshot", "quick_setup", "s3://my-bucket/export/"))
if err != nil {
	// handle error
}

fmt.Printf("Export job started: %d\n", jobID)
```
