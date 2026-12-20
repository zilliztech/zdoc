---
title: "Zilliz Cloud 向け BulkImport() | Go"
slug: /go/go/DataImport-CloudBulkImport
sidebar_label: "Zilliz Cloud 向け BulkImport()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、クラウドのオブジェクト URL およびボリュームインポートソースを含め、RESTful インポート API を介して Zilliz Cloud クラスターに一括インポートジョブを送信します。 | Go"
type: docx
token: shared-DataImport-CloudBulkImport
sidebar_position: 14
keywords: 
  - 一括インポート
  - Zilliz Cloud
  - zilliz cloud
  - クラウド
  - オブジェクト URL
  - ボリュームインポート
  - gov230
displayed_sidebar: goSidebar

---

import Admonition from '@theme/Admonition';

# Zilliz Cloud 向け BulkImport()

クラウドのオブジェクト URL およびボリュームインポートソースを含め、RESTful インポート API を介して Zilliz Cloud クラスターに一括インポートジョブを送信します。

<Admonition type="info" icon="📘" title="Notes">

この操作とそのクラウドオプションのビルダーは、Zilliz Cloud にのみ適用されます。オープンソースの Milvus クラスターでは、[`BulkImport()`](./DataImport-BulkImport) と `NewBulkImportOption` を使用します。

</Admonition>

```go
func NewCloudBulkImportOption(uri string, collectionName string, apiKey string, objectURL string, clusterID string, accessKey string, secretKey string) *BulkImportOption

func NewCloudBulkImportOptionV2(uri string, collectionName string, apiKey string, objectUrls [][]string, clusterID string, accessKey string, secretKey string) *BulkImportOption

func BulkImport(ctx context.Context, option *BulkImportOption) (*BulkImportResponse, error)
```

**パラメーター:**

- **uri** (*string*)

    **[必須]**

    Zilliz Cloud のエンドポイントです（例：`https://api.cloud.zilliz.com`）。関数は `/v2/vectordb/jobs/import/create` を追加します。

- **collectionName** (*string*)

    **[必須]**

    対象コレクションの名前です。

- **apiKey** (*string*)

    **[必須]**

    `Authorization` ヘッダーで `Bearer` トークンとして送信される Zilliz Cloud API キーです。

- **objectUrls** (*[][]string*)

    インポートするデータを含むオブジェクト URL です。内側の各スライスには、単一のオブジェクト URL またはフォルダーが含まれます。`NewCloudBulkImportOptionV2` は複数形を受け取り、`NewCloudBulkImportOption` は非推奨の単一の `objectURL` 文字列を受け取ります。

- **clusterID** (*string*)

    インポートを受け取る Zilliz Cloud クラスター ID です。

- **accessKey** (*string*)

    オブジェクト URL インポートに使用するオブジェクトストレージのアクセスキーです。

- **secretKey** (*string*)

    オブジェクト URL インポートに使用するオブジェクトストレージのシークレットキーです。

**クラウドオプションのフィールド:**

- **ObjectURL** (*string*)

    非推奨の単一オブジェクト URL です。`ObjectUrls` を推奨します。

- **ObjectUrls** (*[][]string*)

    `WithObjectUrls` または `NewCloudBulkImportOptionV2` で設定される、複数形のオブジェクト URL です。

- **ClusterID** (*string*)

    対象の Zilliz Cloud クラスター ID です。

- **ProjectID** / **RegionID** (*string*)

    Zilliz Cloud のプロジェクトデータベースのルーティングフィールドです。`WithProjectDatabase(projectID, regionID)` で設定します。

- **Token** (*string*)

    クラウドの短期認証情報トークンです。`WithToken(token)` で設定します。

- **VolumeName** / **DataPaths** (*string* / *[][]string*)

    Zilliz Cloud のボリュームソースと、その内部のファイルまたはフォルダーのパスです。`WithVolumeSource(volumeName, dataPaths...)` で設定します。

- **AccessKey** / **SecretKey** (*string*)

    オブジェクト URL インポートに使用するオブジェクトストレージの認証情報です。

- **Options** (*map[string]string*)

    REST リクエストに転送される予約済みの追加インポートオプションです。`WithOption(key, value)` で設定します。

**ビルダーメソッド:**

- `WithDbName(dbName string) *BulkImportOption`

    対象データベースの名前を設定します。

- `WithObjectUrls(objectUrls ...[]string) *BulkImportOption`

    インポートするデータを含むオブジェクト URL を設定します。

- `WithVolumeSource(volumeName string, dataPaths ...[]string) *BulkImportOption`

    Zilliz Cloud のボリュームからインポートします。内側の各スライスには、ボリューム内のファイルまたはフォルダーのパスが1つ含まれます。

- `WithProjectDatabase(projectID, regionID string) *BulkImportOption`

    Zilliz Cloud のプロジェクトデータベースのルーティングフィールドを設定します。

- `WithToken(token string) *BulkImportOption`

    クラウドの短期認証情報トークンを設定します。

- `WithAPIKey(key string) *BulkImportOption`

    `Authorization: Bearer` ヘッダーで使用する API キーを設定します。

- `WithOption(key, value string) *BulkImportOption`

    インポート API に転送される予約済みの追加オプションを加えます。

## 例\{#example}

```go
package main

import (
	"context"
	"log"

	"github.com/milvus-io/milvus/client/v3/bulkwriter"
)

func main() {
	ctx := context.Background()
	option := bulkwriter.NewCloudBulkImportOptionV2(
		"https://api.cloud.zilliz.com",
		"my_collection",
		"YOUR_API_KEY",
		[][]string{{"s3://my-bucket/part-0001.parquet"}},
		"YOUR_CLUSTER_ID",
		"YOUR_ACCESS_KEY",
		"YOUR_SECRET_KEY",
	).WithProjectDatabase("YOUR_PROJECT_ID", "YOUR_REGION_ID")

	resp, err := bulkwriter.BulkImport(ctx, option)
	if err != nil {
		log.Fatal(err)
	}
	log.Printf("job id: %s", resp.Data.JobID)
}
```
