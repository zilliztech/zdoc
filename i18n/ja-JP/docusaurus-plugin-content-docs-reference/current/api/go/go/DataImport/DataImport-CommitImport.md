---
title: "CommitImport() | Go"
slug: /go/go/DataImport-CommitImport
sidebar_label: "CommitImport()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、RESTful インポート API を介して一括インポートジョブをコミットします。インポートしたデータがクエリ可能になる前にインポートジョブで明示的な最終コミットが必要な場合など、最初にデータをステージングし、最後にコミットするインポートモードに使用します。 | Go"
type: docx
token: YimZdGvFVoS8k6xn4yWczFxqnwg
sidebar_position: 13
keywords: 
  - NN 検索
  - LLM 評価
  - Sparse と Dense
  - Dense ベクトル
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - CommitImport
  - gov230
displayed_sidebar: goSidebar

---

import Admonition from '@theme/Admonition';

# CommitImport()

この関数は、RESTful インポート API を介して一括インポートジョブをコミットします。最初にデータをステージングし、最後にコミットするインポートモードで使用します。たとえば、インポートしたデータがクエリ可能になる前に、インポートジョブで明示的な最終コミットが必要な場合などです。

<Admonition type="info" icon="📘" title="Notes">

`CommitImport()` は `github.com/milvus-io/milvus/client/v3/bulkwriter` のパッケージレベルの関数であり、`*milvusclient.Client` のメソッドではありません。REST の `/v2/vectordb/jobs/import/commit` エンドポイントを直接呼び出すため、Milvus オープンソースクラスター（`NewCommitImportOption` を使用）と Zilliz Cloud（`NewCloudCommitImportOption` を使用）の両方で機能します。

</Admonition>

```go
func CommitImport(ctx context.Context, option *CommitImportOption) (*CommitImportResponse, error)
```

## リクエスト構文\{#request-syntax}

```go
option := bulkwriter.NewCommitImportOption(uri, jobID).
    WithAPIKey(apiKey)

resp, err := bulkwriter.CommitImport(ctx, option)
```

**パラメーター:**

- **ctx** (*context.Context*)
キャンセルとデッドラインのためのコンテキストです。HTTP リクエストはこのコンテキストを継承するため、キャンセルすると実行中の呼び出しが中止されます。

- **option** (*CommitImportOption*)
セルフホスト型 Milvus では `NewCommitImportOption()`、Zilliz Cloud では `NewCloudCommitImportOption()` で作成するコミットオプションです。`BulkImport()` から返されるジョブ ID が必須です。

```go
type CommitImportOption struct {
    URL       string
    JobID     string
    ClusterID string
    APIKey    string
}
```

- **URL** (*string*)
Milvus または Zilliz Cloud クラスターのベース URL です。パスを含めないでください。関数が `/v2/vectordb/jobs/import/commit` を自動的に追加します。

- **JobID** (*string*)
コミットするインポートジョブの一意の識別子です。`BulkImport()` から返される値を渡します。必須です。

- **ClusterID** (*string*)
Zilliz Cloud クラスター ID です。オプションです。クラウドインポートでのみ使用します。

- **APIKey** (*string*)
`Bearer` ヘッダーとして送信される認可トークンです。オプションです。サーバーがトークンベースの認証を適用する場合は必須です。

**ビルダーメソッド:**

- `WithAPIKey(key string)`

    `Bearer` ヘッダーとして送信する認可トークンを設定します。

**コンストラクター:**

- `NewCommitImportOption(uri string, jobID string)`
セルフホスト型 Milvus クラスター用の CommitImportOption を作成します。

- `NewCloudCommitImportOption(uri string, jobID string, apiKey string, clusterID string)`
Zilliz Cloud クラスター用の CommitImportOption を作成し、`APIKey` と `ClusterID` を事前に設定します。

**戻り値の型:**

*\*CommitImportResponse, error*

**戻り値:**

このクラスは、`CommitImport()` パッケージ関数から返されるレスポンスを表します。共通の `Status` フィールドと `Message` フィールドのために `ResponseBase` を埋め込みます。組み込まれた `CheckStatus()` メソッドを使用して、呼び出しが成功したことを確認してください。

```go
type CommitImportResponse struct {
    ResponseBase
}
```

**パラメーター:**

- **Status** (*int*)
`ResponseBase` から継承されます。値が `0` の場合は成功を示し、それ以外の値はエラーを示します。

- **Message** (*string*)
`ResponseBase` から継承されます。`Status` が 0 以外の場合の、人間が読める形式のエラー説明です。

**メソッド:**

- `CheckStatus()`

    レスポンスステータスを検証します。`Status == 0` の場合は nil を返し、それ以外の場合は `Status` と `Message` を含むフォーマットされたエラーを返します。

**エラー処理:**

- **error**

    失敗の詳細については、`err != nil` を確認してください。一般的な失敗には、不正な形式のオプションペイロード、ネットワークエラー、認証の拒否（`WithAPIKey` の設定が正しくない場合）、およびレスポンスステータスを介して通知されるサーバー側の検証エラーが含まれます。

## 例\{#example}

```go
import (
	"context"
	"log"

	"github.com/milvus-io/milvus/client/v3/bulkwriter"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

milvusAddr := "http://YOUR_CLUSTER_ENDPOINT"
jobID := "453291002847301"

option := bulkwriter.NewCommitImportOption(milvusAddr, jobID).
	WithAPIKey("YOUR_CLUSTER_TOKEN")

resp, err := bulkwriter.CommitImport(ctx, option)
if err != nil {
	log.Fatal(err)
}

if resp.Status != 0 {
	log.Fatalf("commit import failed: %s", resp.Message)
}
```
