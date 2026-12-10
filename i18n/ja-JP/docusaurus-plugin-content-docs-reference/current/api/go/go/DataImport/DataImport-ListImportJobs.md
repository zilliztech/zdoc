---
title: "ListImportJobs() | Go"
slug: /go/go/DataImport-ListImportJobs
sidebar_label: "ListImportJobs()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、指定したコレクションの一括インポートジョブを RESTful API 経由で一覧表示します。未完了および完了済みのインポートジョブの監視、ジョブ履歴のページネーション、コレクション名でのフィルターに使用します。応答の各レコードには、ジョブ ID、現在の状態、進捗率、失敗した場合はその理由が含まれます。 | Go"
type: docx
token: IgHEdnojtokdftxqWfrckpZ1nCg
sidebar_position: 7
keywords: 
  - Milvus の仕組み
  - Zilliz ベクトルデータベース
  - Zilliz データベース
  - 非構造化データ
  - zilliz
  - zilliz cloud
  - クラウド
  - ListImportJobs
  - gov230
displayed_sidebar: goSidebar

---

import Admonition from '@theme/Admonition';

# ListImportJobs()

この関数は、指定したコレクションの一括インポートジョブを RESTful API 経由で一覧表示します。未完了および完了済みのインポートジョブを監視したり、ジョブ履歴をページネーションしたり、コレクション名でフィルターしたりする場合に使用します。応答の各レコードには、ジョブ ID、現在の状態、進捗率、失敗した場合はその理由が含まれます。

<Admonition type="info" icon="📘" title="Notes">

`ListImportJobs()` は、`github.com/milvus-io/milvus/client/v3/bulkwriter` のパッケージレベルの関数です。REST エンドポイント `/v2/vectordb/jobs/import/list` を呼び出し、Milvus オープンソースクラスターと Zilliz Cloud の両方で動作します。

</Admonition>

```go
func ListImportJobs(ctx context.Context, option *ListImportJobsOption) (*ListImportJobsResponse, error)
```

## リクエスト構文\{#request-syntax}

```go
option := bulkwriter.NewListImportJobsOption(uri, collectionName).
    WithAPIKey(apiKey).
    WithPageSize(pageSize).
    WithCurrentPage(currentPage)

resp, err := bulkwriter.ListImportJobs(ctx, option)
```

**パラメーター：**

- **ctx** (*context.Context*)
キャンセルと期限に使用するコンテキストです。HTTP リクエストはこのコンテキストを継承するため、これをキャンセルすると実行中の呼び出しが中止されます。

- **option** (*ListImportJobsOption*)
`NewListImportJobsOption()` で作成されたリストオプションです。`WithCurrentPage()` または `WithPageSize()` で変更しない場合、デフォルトは `CurrentPage: 1, PageSize: 10` です。必須です。

```go
type ListImportJobsOption struct {
    URL            string
    CollectionName string
    ClusterID      string
    APIKey         string
    PageSize       int
    CurrentPage    int
}
```

- **URL** (*string*)
Milvus または Zilliz Cloud クラスターのベース URL です。パスは含めないでください。関数が `/v2/vectordb/jobs/import/list` を自動的に追加します。

- **CollectionName** (*string*)
インポートジョブを一覧表示するコレクションの名前です。必須です。

- **ClusterID** (*string*)
Zilliz Cloud のクラスター ID です。オプションであり、クラウドインポートでのみ使用されます。

- **APIKey** (*string*)
`Bearer` ヘッダーとして送信される認可トークンです。オプションですが、サーバーがトークンベースの認証を適用する場合は必須です。

- **PageSize** (*int*)
1 ページあたりに返すジョブ数です。デフォルトは `10` です。上書きするには `WithPageSize()` を使用します。

- **CurrentPage** (*int*)
ページインデックスで、`1` から始まります。デフォルトは `1` です。上書きするには `WithCurrentPage()` を使用します。

**ビルダーメソッド：**

- `WithAPIKey(key string)`
`Bearer` ヘッダーとして送信される認可トークンを設定します。

- `WithPageSize(pageSize int)`
1 ページあたりに返すジョブ数を設定します。

- `WithCurrentPage(currentPage int)`
`1` から始まるページインデックスを設定します。

**コンストラクター：**

- `NewListImportJobsOption(uri string, collectionName string)`

    適切なデフォルト値（`CurrentPage: 1, PageSize: 10`）で ListImportJobsOption を作成します。

**戻り値の型：**

*\*ListImportJobsResponse, error*

**戻り値：**

このクラスは、パッケージ関数 `ListImportJobs()` によって返される応答を表します。ステータスフィールド用に `ResponseBase` を埋め込み、ネストされた `ListImportJobData` 構造体を通じて、ページネーションされたジョブリストを公開します。`Data.Records` の各エントリは、1 つの一括インポートジョブを表す `ImportJobRecord` です。

```go
type ListImportJobsResponse struct {
    ResponseBase
    Data *ListImportJobData \`json:"data"\`
}

type ListImportJobData struct {
    Records []*ImportJobRecord \`json:"records"\`
}

type ImportJobRecord struct {
    JobID          string \`json:"jobId"\`
    CollectionName string \`json:"collectionName"\`
    State          string \`json:"state"\`
    Progress       int64  \`json:"progress"\`
    Reason         string \`json:"reason"\`
}
```

**パラメーター：**

- **Status** (*int*)
`ResponseBase` から継承されます。値が `0` の場合は成功を示します。

- **Message** (*string*)
`ResponseBase` から継承されます。`Status` が 0 以外の場合のエラー説明です。

- **Data.Records** (*[]\*ImportJobRecord*)
現在のページに対して返されるジョブレコードのスライスです。フィルターに一致するジョブがない場合、空になることがあります。

**ImportJobRecord フィールド：**

- **JobID** (*string*)
インポートジョブの一意の識別子です。

- **CollectionName** (*string*)
ジョブが対象とするコレクションです。

- **State** (*string*)
現在のジョブ状態です。一般的な値には `Pending`、`Importing`、`Completed`、`Failed` があります。

- **Progress** (*int64*)
`[0, 100]` の範囲で表される完了率です。

- **Reason** (*string*)
`State == "Failed"` の場合の失敗理由です。それ以外の場合は空です。

**エラーハンドリング：**

- **error**

    失敗の詳細については、`err != nil` を確認してください。失敗には、形式が正しくないオプション、ネットワークの問題、認証エラー、応答ステータスを通じて報告されるサーバー側のエラーが含まれます。

## 例\{#example}

```go
import (
	"context"
	"fmt"
	"log"

	"github.com/milvus-io/milvus/client/v3/bulkwriter"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

milvusAddr := "http://YOUR_CLUSTER_ENDPOINT"
collectionName := "quick_setup"

option := bulkwriter.NewListImportJobsOption(milvusAddr, collectionName).
	WithAPIKey("YOUR_CLUSTER_TOKEN").
	WithPageSize(20).
	WithCurrentPage(1)

resp, err := bulkwriter.ListImportJobs(ctx, option)
if err != nil {
	log.Fatal(err)
}

for _, job := range resp.Data.Records {
	fmt.Printf("%s\t%s\t%d%%\n", job.JobID, job.State, job.Progress)
}
```
