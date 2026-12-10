---
title: "AbortImport() | Go"
slug: /go/go/DataImport-AbortImport
sidebar_label: "AbortImport()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、RESTful インポート API を介して一括インポートジョブを中止します。 | Go"
type: docx
token: MYVqdXiLjoYbB2xQeQHcjrf1nmu
sidebar_position: 10
keywords: 
  - ハイブリッドベクトル検索
  - 動画の重複排除
  - 動画類似検索
  - ベクトル検索
  - zilliz
  - zilliz cloud
  - クラウド
  - AbortImport
  - gov230
displayed_sidebar: goSidebar

---

import Admonition from '@theme/Admonition';

# AbortImport()

この関数は、RESTful インポート API を介して一括インポートジョブを中止します。実行中のインポートジョブを停止し、それまでにステージングされたデータを破棄する場合に使用します。

<Admonition type="info" icon="📘" title="Notes">

`AbortImport()` は `github.com/milvus-io/milvus/client/v3/bulkwriter` のパッケージレベルの関数であり、`*milvusclient.Client` のメソッドではありません。REST エンドポイント `/v2/vectordb/jobs/import/abort` を直接使用するため、Milvus オープンソースクラスター（`NewAbortImportOption` を使用）と Zilliz Cloud（`NewCloudAbortImportOption` を使用）の両方で動作します。

</Admonition>

```go
func AbortImport(ctx context.Context, option *AbortImportOption) (*AbortImportResponse, error)
```

## リクエスト構文\{#request-syntax}

```go
option := bulkwriter.NewAbortImportOption(uri, jobID).
    WithAPIKey(apiKey)

resp, err := bulkwriter.AbortImport(ctx, option)
```

**パラメーター:**

- **ctx** (*context.Context*)
キャンセルと期限のためのコンテキストです。HTTP リクエストはこのコンテキストを継承するため、これをキャンセルすると実行中の呼び出しが中止されます。

- **option** (*AbortImportOption*)
セルフホストの Milvus では `NewAbortImportOption()`、Zilliz Cloud では `NewCloudAbortImportOption()` で作成する中止オプションです。`BulkImport()` から返されるジョブ ID が必要です。

```go
type AbortImportOption struct {
    URL       string
    JobID     string
    ClusterID string
    APIKey    string
}
```

- **URL** (*string*)
Milvus クラスターまたは Zilliz Cloud クラスターのベース URL です。パスは含めないでください。関数は `/v2/vectordb/jobs/import/abort` を自動的に追加します。

- **JobID** (*string*)
中止するインポートジョブの一意の識別子です。`BulkImport()` から返される値を渡します。必須です。

- **ClusterID** (*string*)
Zilliz Cloud クラスター ID です。省略可能です。クラウドインポートでのみ使用されます。

- **APIKey** (*string*)
`Bearer` ヘッダーとして送信される認可トークンです。省略可能です。サーバーがトークンベース認証を強制する場合は必須です。

**ビルダーメソッド:**

- `WithAPIKey(key string)`

    これは、`Bearer` ヘッダーとして送信される認可トークンを設定します。

**コンストラクター:**

- `NewAbortImportOption(uri string, jobID string)`
セルフホストの Milvus クラスター用の AbortImportOption を作成します。

- `NewCloudAbortImportOption(uri string, jobID string, apiKey string, clusterID string)`
Zilliz Cloud クラスター用の AbortImportOption を作成し、`APIKey` と `ClusterID` を事前に入力します。

**戻り値の型:**

*\*AbortImportResponse, error*

**戻り値:**

この構造体は、`AbortImport()` パッケージ関数から返されるレスポンスを表します。共通の `Status` および `Message` フィールドのために `ResponseBase` を埋め込みます。呼び出しが成功したことを確認するには、埋め込まれた `CheckStatus()` メソッドを使用します。

```go
type AbortImportResponse struct {
    ResponseBase
}
```

**パラメーター:**

- **Status** (*int*)
`ResponseBase` から継承されます。値が `0` の場合は成功を示し、それ以外の値の場合はエラーを示します。

- **Message** (*string*)
`ResponseBase` から継承されます。`Status` が 0 以外の場合の、人が読める形式のエラー説明です。

**メソッド:**

- `CheckStatus()`

    これはレスポンスのステータスを検証します。`Status == 0` の場合は nil を返し、それ以外の場合は `Status` と `Message` を含むフォーマット済みのエラーを返します。

**エラーハンドリング:**

- **error**

    失敗の詳細については、`err != nil` を確認してください。一般的な失敗には、不正な形式のオプションペイロード、ネットワークエラー、認証の拒否（`WithAPIKey` が正しく設定されていない場合）、およびレスポンスのステータスで示されるサーバー側の検証エラーがあります。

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

option := bulkwriter.NewAbortImportOption(milvusAddr, jobID).
	WithAPIKey("YOUR_CLUSTER_TOKEN")

resp, err := bulkwriter.AbortImport(ctx, option)
if err != nil {
	log.Fatal(err)
}

if resp.Status != 0 {
	log.Fatalf("abort import failed: %s", resp.Message)
}
```
