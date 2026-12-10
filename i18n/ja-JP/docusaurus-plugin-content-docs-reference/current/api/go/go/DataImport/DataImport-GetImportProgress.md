---
title: "GetImportProgress() | Go"
slug: /go/go/DataImport-GetImportProgress
sidebar_label: "GetImportProgress()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、RESTful API を介して単一の一括インポートジョブの詳細な進行状況を取得します。`BulkImport()` で送信されたジョブの `State` が `Completed` または `Failed` に達するまで、そのジョブをポーリングする場合に使用します。レスポンスには、全体の進行状況、インポート済み行数/expected 行数の合計、ファイルサイズ、およびファイルごとの進行状況の詳細が含まれます。 | Go"
type: docx
token: XwEZdXtExoaU4IxWu4yc6HiQnph
sidebar_position: 4
keywords: 
  - 大規模言語モデル
  - ベクトル化
  - k 最近傍アルゴリズム
  - ANNS
  - zilliz
  - zilliz cloud
  - クラウド
  - GetImportProgress
  - gov230
displayed_sidebar: goSidebar

---

import Admonition from '@theme/Admonition';

# GetImportProgress()

この関数は、RESTful API を介して単一の一括インポートジョブの詳細な進行状況を取得します。`BulkImport()` で送信されたジョブの `State` が `Completed` または `Failed` に達するまで、そのジョブをポーリングする場合に使用します。レスポンスには、全体の進行状況、インポート済み行数/expected 行数の合計、ファイルサイズ、およびファイルごとの進行状況の詳細が含まれます。

<Admonition type="info" icon="📘" title="Notes">

`GetImportProgress()` は `github.com/milvus-io/milvus/client/v3/bulkwriter` にあるパッケージレベルの関数です。REST の `/v2/vectordb/jobs/import/describe` エンドポイントを呼び出し、Milvus のオープンソースクラスター（`NewGetImportProgressOption` を使用）と Zilliz Cloud（`NewCloudGetImportProgressOption` を使用）の両方で動作します。

</Admonition>

```go
func GetImportProgress(ctx context.Context, option *GetImportProgressOption) (*GetImportProgressResponse, error)
```

## リクエスト構文\{#request-syntax}

```go
option := bulkwriter.NewGetImportProgressOption(uri, jobID).
    WithAPIKey(apiKey)

resp, err := bulkwriter.GetImportProgress(ctx, option)
```

**パラメーター：**

- **ctx** (*context.Context*)
キャンセルと期限のためのコンテキストです。HTTP リクエストはこのコンテキストを継承するため、キャンセルすると実行中の呼び出しが中止されます。

- **option** (*GetImportProgressOption*)
セルフホストの Milvus では `NewGetImportProgressOption()`、Zilliz Cloud では `NewCloudGetImportProgressOption()` を使用して作成された進行状況オプションです。`BulkImport()` から返されたジョブ ID が必要です。必須です。

```go
type GetImportProgressOption struct {
    URL       string
    JobID     string
    ClusterID string
    APIKey    string
}
```

- **URL** (*string*)
Milvus または Zilliz Cloud クラスターのベース URL です。パスは含めないでください。関数が `/v2/vectordb/jobs/import/describe` を自動的に追加します。

- **JobID** (*string*)
確認するインポートジョブの一意の識別子です。`BulkImport()` から返された値を渡します。必須です。

- **ClusterID** (*string*)
Zilliz Cloud クラスター ID です。オプションです。クラウドインポートでのみ使用されます。

- **APIKey** (*string*)
`Bearer` ヘッダーとして送信される認可トークンです。オプションです。サーバーがトークンベースの認証を強制する場合は必須です。

**ビルダーメソッド：**

- `WithAPIKey(key string)`

    `Bearer` ヘッダーとして送信される認可トークンを設定します。

**コンストラクター：**

- `NewGetImportProgressOption(uri string, jobID string)`
セルフホストの Milvus クラスター用の GetImportProgressOption を作成します。

- `NewCloudGetImportProgressOption(uri string, jobID string, apiKey string, clusterID string)`
Zilliz Cloud クラスター用の GetImportProgressOption を作成し、`APIKey` と `ClusterID` を事前に設定します。

**戻り値の型：**

*\*GetImportProgressResponse, error*

**戻り値：**

このクラスは、`GetImportProgress()` パッケージ関数によって返されるレスポンスを表します。`ResponseBase` を埋め込み、詳細な進行状況のペイロードを `ImportProgressData` を介して公開します。これには、ジョブ全体の統計情報と、ファイルごとの `Details` スライスが含まれます。

```go
type GetImportProgressResponse struct {
    ResponseBase
    Data *ImportProgressData `json:"data"`
}

type ImportProgressData struct {
    CollectionName string                  `json:"collectionName"`
    JobID          string                  `json:"jobId"`
    CompleteTime   string                  `json:"completeTime"`
    State          string                  `json:"state"`
    Progress       int64                   `json:"progress"`
    ImportedRows   int64                   `json:"importedRows"`
    TotalRows      int64                   `json:"totalRows"`
    Reason         string                  `json:"reason"`
    FileSize       int64                   `json:"fileSize"`
    Details        []*ImportProgressDetail `json:"details"`
}

type ImportProgressDetail struct {
    FileName     string `json:"fileName"`
    FileSize     int64  `json:"fileSize"`
    Progress     int64  `json:"progress"`
    CompleteTime string `json:"completeTime"`
    State        string `json:"state"`
    ImportedRows int64  `json:"importedRows"`
    TotalRows    int64  `json:"totalRows"`
}
```

**パラメーター：**

- **Status** (*int*)
`ResponseBase` から継承されます。値が `0` の場合は成功を示します。

- **Message** (*string*)
`ResponseBase` から継承されます。`Status` が 0 以外の場合のエラー説明です。

- **Data** (*\*ImportProgressData*)
要求されたジョブの進行状況ペイロードです。

**ImportProgressData のフィールド：**

- **CollectionName** (*string*)
ジョブの対象となるコレクションです。

- **JobID** (*string*)
インポートジョブの一意の識別子です。

- **State** (*string*)
現在のジョブ状態です。一般的な値には `Pending`、`Importing`、`Completed`、`Failed` が含まれます。

- **Progress** (*int64*)
`[0, 100]` の範囲の全体の完了率です。

- **ImportedRows** (*int64*)
コレクションにすでにインポートされた行数です。

- **TotalRows** (*int64*)
すべてのソースファイルから想定される合計行数です。

- **FileSize** (*int64*)
すべてのソースファイルの合計サイズ（バイト単位）です。

- **CompleteTime** (*string*)
ジョブの完了タイムスタンプです。ジョブが終了状態に達するまでは空です。

- **Reason** (*string*)
`State == "Failed"` の場合の失敗理由です。それ以外の場合は空です。

- **Details** (*[]\ImportProgressDetail*)
親フィールドと同じ構造を持ち、それぞれ 1 つのソースファイルを対象とする、ファイルごとの進行状況エントリです。

**エラー処理：**

- **error**

    `err != nil` を確認して、失敗の詳細を把握してください。失敗には、オプションの形式不備、ネットワークの問題、不明または期限切れのジョブ ID、レスポンスのステータスで報告されるサーバー側のエラーが含まれます。

## 例\{#example}

```go
import (
	"context"
	"fmt"
	"log"
	"time"

	"github.com/milvus-io/milvus/client/v3/bulkwriter"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

milvusAddr := "http://YOUR_CLUSTER_ENDPOINT"
jobID := "453291002847301"

option := bulkwriter.NewGetImportProgressOption(milvusAddr, jobID).
	WithAPIKey("YOUR_CLUSTER_TOKEN")

for {
	resp, err := bulkwriter.GetImportProgress(ctx, option)
	if err != nil {
		log.Fatal(err)
	}
	fmt.Printf("State=%s Progress=%d%% Rows=%d/%d\n",
		resp.Data.State, resp.Data.Progress, resp.Data.ImportedRows, resp.Data.TotalRows)

	if resp.Data.State == "Completed" || resp.Data.State == "Failed" {
		break
	}
	time.Sleep(2 * time.Second)
}
```
