---
title: "BulkImport() | Go"
slug: /go/go/DataImport-BulkImport
sidebar_label: "BulkImport()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、RESTful インポート API を介して一括インポートジョブを Milvus または Zilliz Cloud クラスターに送信します。オブジェクトストレージにすでにステージングされている大規模データセットや、ファイルパスのリストでアクセスできる大規模データセットをロードする必要がある場合に使用します。呼び出しはジョブ ID を返してすぐに完了します。ジョブの進行状況は `GetImportProgress()` で追跡し、未処理のジョブは `ListImportJobs()` で一覧表示します。 | Go"
type: docx
token: Dgy5deK30oq5pVxoy7lcgt9InPg
sidebar_position: 1
keywords: 
  - 近似最近傍検索
  - Agentic RAG
  - RAG LLM アーキテクチャ
  - プライベート LLM
  - zilliz
  - zilliz cloud
  - クラウド
  - BulkImport
  - gov230
displayed_sidebar: goSidebar

---

import Admonition from '@theme/Admonition';

# BulkImport()

この関数は、RESTful インポート API を介して一括インポートジョブを Milvus または Zilliz Cloud クラスターに送信します。オブジェクトストレージにすでにステージングされている大規模データセットや、ファイルパスのリストでアクセスできる大規模データセットをロードする必要がある場合に使用します。呼び出しはジョブ ID を返してすぐに完了します。ジョブの進行状況は `GetImportProgress()` で追跡し、未処理のジョブは `ListImportJobs()` で一覧表示します。

<Admonition type="info" icon="📘" title="Notes">

`BulkImport()` は `github.com/milvus-io/milvus/client/v3/bulkwriter` にあるパッケージレベルの関数であり、`*milvusclient.Client` のメソッドではありません。REST の `/v2/vectordb/jobs/import/create` エンドポイントを直接呼び出すため、Milvus のオープンソースクラスター（`NewBulkImportOption` を使用）と Zilliz Cloud（`NewCloudBulkImportOption` を使用）の両方で動作します。

</Admonition>

```go
func BulkImport(ctx context.Context, option *BulkImportOption) (*BulkImportResponse, error)
```

## リクエスト構文\{#request-syntax}

```go
option := bulkwriter.NewBulkImportOption(uri, collectionName, files).
    WithPartition(partitionName).
    WithAPIKey(apiKey)

resp, err := bulkwriter.BulkImport(ctx, option)
```

**パラメーター：**

- **ctx** (*context.Context*)
キャンセルと期限のためのコンテキストです。HTTP リクエストはこのコンテキストを継承するため、キャンセルすると実行中の呼び出しが中止されます。

- **option** (*BulkImportOption*)
セルフホストの Milvus では `NewBulkImportOption()`、Zilliz Cloud では `NewCloudBulkImportOption()` を使用して作成された、すべての項目が設定済みのインポートオプションです。必須です。

```go
type BulkImportOption struct {
    URL            string
    CollectionName string
    Files          [][]string
    PartitionName  string
    APIKey         string
    ObjectURL      string
    ClusterID      string
    AccessKey      string
    SecretKey      string
    Options        map[string]string
}
```

- **URL** (*string*)
Milvus または Zilliz Cloud クラスターのベース URL です。パスは含めないでください。関数が `/v2/vectordb/jobs/import/create` を自動的に追加します。

- **CollectionName** (*string*)
対象コレクションの名前です。必須です。

- **Files** (*[][]string*)
インポートするファイルパスのリストです。内側の各スライスは、一緒にインポートされるファイルのバッチを表します。`NewBulkImportOption()` で使用します。クラウドインポートではオプションです。

- **PartitionName** (*string*)
コレクション内の対象パーティションです。オプションです。省略した場合、データはデフォルトのパーティションに格納されます。

- **APIKey** (*string*)
`Bearer` ヘッダーとして送信される認可トークンです。オプションです。サーバーがトークンベースの認証を強制する場合は必須です。

- **ObjectURL** (*string*)
クラウドインポート用の S3 または互換性のあるオブジェクト URL です。`NewCloudBulkImportOption()` で使用します。オプションです。

- **ClusterID** (*string*)
Zilliz Cloud クラスター ID です。`NewCloudBulkImportOption()` で使用します。オプションです。

- **AccessKey** (*string*)
オブジェクトストアのアクセスキーです。オプションです。

- **SecretKey** (*string*)
オブジェクトストアのシークレットキーです。オプションです。

- **Options** (*map[string]string*)
インポート API に転送される追加のキーと値のパラメーターです。エントリを追加するには `WithOption()` を使用します。

**ビルダーメソッド：**

- `WithPartition(partitionName string)`
インポートされるデータの対象パーティションを設定します。

- `WithAPIKey(key string)`
`Bearer` ヘッダーとして送信される認可トークンを設定します。

- `WithOption(key, value string)`
リクエストペイロードに追加のキーと値のパラメーターを追加します。複数のエントリを追加するには、複数回呼び出します。

**コンストラクター：**

- `NewBulkImportOption(uri string, collectionName string, files [][]string)`
セルフホストの Milvus クラスター用の BulkImportOption を作成します。`files` 引数はバッチのリストで、各バッチはファイルパスのスライスです。

- `NewCloudBulkImportOption(uri string, collectionName string, apiKey string, objectURL string, clusterID string, accessKey string, secretKey string)`
Zilliz Cloud クラスター用の BulkImportOption を作成します。クラウドオブジェクトストレージには `Files` ではなく `ObjectURL` を使用します。

**戻り値の型：**

*\*BulkImportResponse, error*

**戻り値：**

このクラスは、`BulkImport()` パッケージ関数によって返されるレスポンスを表します。共通の `Status` フィールドと `Message` フィールドのために `ResponseBase` を埋め込み、割り当てられたインポートジョブ ID を `Data.JobID` の下に公開します。`Data` を読み取る前に、埋め込みの `CheckStatus()` メソッドを使用して呼び出しが成功したことを確認してください。

```go
type BulkImportResponse struct {
    ResponseBase
    Data struct {
        JobID string `json:"jobId"`
    } `json:"data"`
}
```

**パラメーター：**

- **Status** (*int*)
`ResponseBase` から継承されます。値が `0` の場合は成功を示し、それ以外の値はエラーを示します。

- **Message** (*string*)
`ResponseBase` から継承されます。`Status` が 0 以外の場合の、人が読める形式のエラー説明です。

- **Data.JobID** (*string*)
送信された一括インポートジョブに割り当てられた一意の識別子です。完了を追跡するには、これを `GetImportProgress()` に渡します。

**メソッド：**

- `CheckStatus()`

    レスポンスのステータスを検証します。`Status == 0` の場合は nil を返し、それ以外の場合は `Status` と `Message` を含む書式化されたエラーを返します。

**エラー処理：**

- **error**

    `err != nil` を確認して、失敗の詳細を把握してください。一般的な失敗には、オプションのペイロードの形式不備、ネットワークエラー、認証の拒否（`WithAPIKey` が正しく設定されていない場合）、レスポンスのステータスで通知されるサーバー側の検証エラーなどがあります。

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
files := [][]string{
	{"data/part_001.json"},
	{"data/part_002.json"},
}

option := bulkwriter.NewBulkImportOption(milvusAddr, collectionName, files).
	WithAPIKey("YOUR_CLUSTER_TOKEN")

resp, err := bulkwriter.BulkImport(ctx, option)
if err != nil {
	log.Fatal(err)
}

fmt.Println(resp.Data.JobID)
```
