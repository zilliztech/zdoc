---
title: "GetExportSnapshotState() | Go"
slug: /go/go/Snapshot-GetExportSnapshotState
sidebar_label: "GetExportSnapshotState()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、非同期スナップショットエクスポートジョブのステータスと進捗状況を照会します。 | Go"
type: docx
token: Coq7d7x5qoOApzxWQAZcQ2wSnee
sidebar_position: 4
keywords: 
  - Milvus オープンソース
  - Milvus の仕組み
  - Zilliz ベクトルデータベース
  - Zilliz データベース
  - zilliz
  - zilliz cloud
  - クラウド
  - GetExportSnapshotState
  - gov230
displayed_sidebar: goSidebar

---

# GetExportSnapshotState()

この操作は、非同期スナップショットエクスポートジョブのステータスと進捗状況を照会します。

```go
func (c *Client) GetExportSnapshotState(ctx context.Context, opt GetExportSnapshotStateOption, callOptions ...grpc.CallOption) (*milvuspb.ExportSnapshotInfo, error)
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewGetExportSnapshotStateOption(jobID)

info, err := cli.GetExportSnapshotState(ctx, option)
```

**パラメーター：**

- **jobID** (*int64*)

    `ExportSnapshot()` によって返されるジョブ ID です。

**ビルダーメソッド：**

- `NewGetExportSnapshotStateOption(jobID int64)`

    エクスポートジョブを照会するための新しいオプションを作成します。

**戻り値の型：**

*milvuspb.ExportSnapshotInfo, error*

**戻り値：**

指定したエクスポートスナップショットジョブの永続状態です。操作に失敗した場合は、エラーを返します。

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

info, err := cli.GetExportSnapshotState(ctx, milvusclient.NewGetExportSnapshotStateOption(jobID))
if err != nil {
	// handle error
}

fmt.Printf("Export state: %v\n", info.GetState())
```
