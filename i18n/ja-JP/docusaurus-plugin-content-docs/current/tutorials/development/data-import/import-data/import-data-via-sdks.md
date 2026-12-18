---
title: "データのインポート（SDK） | Cloud"
slug: /import-data-via-sdks
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このガイドでは、SDK を使用して bulk-writer API と bulk-import API でコレクションにデータをインポートする方法について説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-import-data-via-sdks
sidebar_label: "SDKs"
sidebar_position: 84
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/import-data-via-sdks/source.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# データのインポート（SDK）

このガイドでは、bulk-writer API と bulk-import API を使用して、SDK でコレクションにデータをインポートする方法について説明します。

または、データの準備と Zilliz Cloud コレクションへのデータのインポートの両方を扱う[当社のエンドツーエンド高速コース](./data-import-zero-to-hero)も参照してください。

<Admonition type="info" title="Notes">

Zilliz Cloud では現在、クラスターをホストするクラウドプロバイダーに関係なく、任意のオブジェクトストレージサービスから任意の Zilliz Cloud クラスターにデータをインポートできます。たとえば、AWS S3 バケットから GCP にデプロイされた Zilliz Cloud クラスターにデータをインポートできます。

低レイテンシーで安定したエクスペリエンスを確保するため、ターゲットクラスターと同じプロバイダーかつ同じリージョンのバケットまたは BLOB コンテナーを使用することをお勧めします。

</Admonition>

## 依存関係をインストールする\{#install-dependencies}

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"}]}>

<TabItem value='python'>

ターミナルで次のコマンドを実行して、**pymilvus** と **minio** をインストールするか、最新バージョンにアップグレードしてください。

```shell
python3 -m pip install --upgrade pymilvus minio
```

</TabItem>

<TabItem value='java'>

- Apache Maven の場合は、**pom.xml** の依存関係に以下を追加します。

```java
<dependency>
  <groupId>io.milvus</groupId>
  <artifactId>milvus-sdk-java</artifactId>
  <version>3.0.10</version>
</dependency>

<dependency>
  <groupId>io.milvus</groupId>
  <artifactId>milvus-sdk-java-bulkwriter</artifactId>
  <version>3.0.10</version>
</dependency>

<dependency>
    <groupId>io.minio</groupId>
    <artifactId>minio</artifactId>
    <version>8.5.9</version>
</dependency>
```

- Gradle/Grails, の構成では、次を実行します。

```shell
implementation 'io.milvus:milvus-sdk-java:3.0.10'
implementation 'io.milvus:milvus-sdk-java-bulkwriter:3.0.10'
implementation 'io.minio:minio:8.5.9'
```

</TabItem>

</Tabs>

## 準備済みデータを確認する\{#check-prepared-data}

[BulkWriter ツール](./use-bulkwriter) を使用してデータを準備し、準備済みファイルへのパスを取得したら、そのデータを Zilliz Cloud コレクションにインポートする準備が整います。準備ができているかどうかは、次の手順で確認できます。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"}]}>
<TabItem value='python'>

```python
from minio import Minio
from pymilvus import MilvusClient, DataType
from pymilvus.bulk_writer import bulk_import
import json
from pymilvus.bulk_writer import get_import_progress
from pymilvus.bulk_writer import list_import_jobs

# Third-party constants
ACCESS_KEY = "YOUR_ACCESS_KEY"
SECRET_KEY = "YOUR_SECRET_KEY"
BUCKET_NAME = "YOUR_BUCKET_NAME"
REMOTE_PATH = "YOUR_REMOTE_PATH"

client = Minio(
    endpoint="storage.googleapis.com", # use 's3.amazonaws.com' for AWS S3
    access_key=ACCESS_KEY,
    secret_key=SECRET_KEY,
    secure=True
)

objects = client.list_objects(
    bucket_name=BUCKET_NAME,
    prefix=REMOTE_PATH,
    recursive=True
)

print([obj.object_name for obj in objects])

# Output
#
# [
#     "folder/1/claps.npy",
#     "folder/1/id.npy",
#     "folder/1/link.npy",
#     "folder/1/publication.npy",
#     "folder/1/reading_time.npy",
#     "folder/1/responses.npy",
#     "folder/1/title.npy",
#     "folder/1/vector.npy"
# ]
```

</TabItem>

<TabItem value='java'>

```java
// Third-party constants
String ACCESS_KEY = "YOUR_ACCESS_KEY";
String SECRET_KEY = "YOUR_SECRET_KEY";
String BUCKET_NAME = "YOUR_BUCKET_NAME";
String REMOTE_PATH = "YOUR_REMOTE_PATH";

MinioClient minioClient = MinioClient.builder()
        .endpoint("storage.googleapis.com") // use 's3.amazonaws.com' for AWS S3
        .credentials(ACCESS_KEY, SECRET_KEY)
        .build();

Iterable<Result<Item>> results = minioClient.listObjects(
    ListObjectsArgs.builder().bucket(BUCKET_NAME).prefix(REMOTE_PATH).build()
);

for (Result<Item> result : results) {
    System.out.println(result.get().objectName());
}

// Output
// [[1.parquet]]
```

</TabItem>
</Tabs>

## ソースファイル内の StructArray フィールド\{#structarray-fields-in-source-files}

[StructArray](/docs/use-array-of-structs) フィールドの格納方法は、ソースファイルの形式ごとに異なります。インポートリーダーは、次のいずれかの構造を想定しています。

| 形式 | StructArray フィールドの構造 |
| --- | --- |
| JSON, JSONL | フィールド値は、Struct 要素ごとに 1 つのオブジェクトを持つオブジェクトのリストで、サブフィールド名をキーとします。例：`"chunks": [{"text": "...", "section": "index", "emb": [0.1, 0.2]}, ...]`。 |
| CSV | セルには、JSON 形式と同じ JSON テキストが格納されます。インポートジョブに設定された `nullkey`、または JSON の `null` は、StructArray の null 値を示します。 |
| Parquet | StructArray フィールドごとに 1 列が割り当てられ、型は `list<struct<...>>` で、サブフィールドごとに 1 つの struct 子要素が割り当てられます。スカラーサブフィールドはスカラー子要素、ベクトルサブフィールドはその要素型のリスト（`list<float32>` など）、配列サブフィールドは `list<T>` 子要素です。 |
| NumPy | サポートされていません。NumPy ファイルではトップレベルフィールドごとに 1 ファイルを保持し、StructArray フィールドを表現できません。StructArray フィールドを持つコレクションには、JSON、CSV、Parquet ファイルを使用してください。 |

次のルールは、サポートされているすべての形式の StructArray 値に適用されます。

- 各 Struct 要素内では、`chunks[text]` のようなパスではなく、サブフィールド名を使用してください。`chunks[text]` という名前のフラットな列またはキーは拒否されます。

- Struct 要素自体を null にすることはできません（例：`[null, {...}]`）。StructArray 値全体を null にできるのは、StructArray フィールドが nullable の場合のみです。

- コレクションのサブフィールドではないキーまたは Parquet 子要素（削除されたサブフィールドを含む）は無視されます。

- 要素が null を許容するサブフィールドでキーが欠落している場合、または値が `null` の場合、その Struct 要素の null 値としてインポートされるため、サブフィールドが追加される前に書き込まれたファイルも、そのサブフィールドなしでインポートできます。それ以外の場所に `null` があると、インポートは失敗します。配列サブフィールドの場合、`null` は内部配列の null であり、内部配列内の `null` は、サブフィールドが許可している場合に内部値の null になります。

- Binlog インポート（バックアップの復元など）とスナップショットソースのインポートは、要素が null を許容するサブフィールドまたはスカラー配列サブフィールドを持つコレクションでは拒否されます。

pymilvus BulkWriter は、要素が null を許容するサブフィールドや null 許容の StructArray 値を含め、サポートされているすべての形式で上記の StructArray 構造をサポートしています。writer の `add_row()` 呼び出しでも同じ行構造を使用してください。

スキーマ側の制限については、[StructArray の制限](/docs/struct-array-limits) を参照してください。

## データをインポートする\{#import-data}


データとコレクションの準備ができたら、ボリューム経由または外部ストレージ（オブジェクトストレージバケットやブロックストレージの BLOB コンテナーなど）経由で、特定のコレクションにデータをインポートできます。

### ボリューム経由でデータをインポートする\{#import-data-via-volume}

ボリュームからデータをインポートするには、まず[マネージドボリュームまたは外部ボリューム](./managed-volume)を作成します。マネージドボリュームの場合は、データファイルをボリュームにアップロードします。外部ボリュームの場合は、データファイルがマッピングされたクラウドストレージバケットにあることを確認します。その後、次の手順でデータをインポートします。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# The value of the URL is fixed.
url = "https://api.cloud.zilliz.com"
api_key = ""
cluster_id = "inxx-xxxxxxxxxxxxxxx"
volume_name = "my-first-volume"
data_path = "dataPath"

print(f"\n===================== import files to cloud vectordb ====================")

resp = bulk_import(
    url=url,
    api_key=api_key,
    cluster_id=cluster_id,
    collection_name='medium_articles',
    volume_name=volume_name,
    data_paths=[[data_path]]
)
print(resp.json())
```

</TabItem>

<TabItem value='java'>

```java
/**
 * The value of the URL is fixed.
 */
String CLOUD_API_ENDPOINT = "https://api.cloud.zilliz.com";
String CLUSTER_ID = "inxx-xxxxxxxxxxxxxxx";
String API_KEY = "";
String VOLUME_NAME = "my-first-volume";
List<String> DATA_PATH = Lists.newArrayList("dataPath");
VolumeImportRequest volumeImportRequest = VolumeImportRequest.builder()
        .apiKey(API_KEY)
        .clusterId(CLUSTER_ID).collectionName("medium_articles")
        .volumeName(VOLUME_NAME)
        .dataPaths(Lists.newArrayList(Collections.singleton(DATA_PATH)))
        .build();
String bulkImportResult = BulkImportUtils.bulkImport(CLOUD_API_ENDPOINT, volumeImportRequest);
System.out.println(bulkImportResult);
JsonObject bulkImportObject = new Gson().fromJson(bulkImportResult, JsonObject.class);
String jobId = bulkImportObject.getAsJsonObject("data").get("jobId").getAsString();
System.out.println("Create a bulkImport task, job id: " + jobId);

// 0f7fe853-d93e-4681-99f2-4719c63585cc
```

</TabItem>

<TabItem value='go'>

```go
// Note: Cloud volume import (volumeName + dataPaths) is not supported in milvus-sdk-go as of v3.0.0.
```

</TabItem>

<TabItem value='rust'>

```rust
// The value of the URL is fixed.
let config = BulkImportConfig::new()
    .url("https://api.cloud.zilliz.com")
    .api_key("YOUR_API_KEY");
let bulk_import = BulkImport::new(&config)?;

let request = BulkImportRequest::builder()
    .collection_name("medium_articles")
    .cluster_id("inxx-xxxxxxxxxxxxxxx")
    .volume_name("my-first-volume")
    .data_paths([["dataPath"]])
    .build()?;

let resp = bulk_import.bulk_import(request).await?;
println!("{:?}", resp.job_id());
```

</TabItem>

<TabItem value='c++'>

```c++
// Note: milvus::BulkImport::CreateImportJobs() implements the import REST API,
// but as of v3.0.3 it does not accept the cloud volume-import parameters
// (volumeName/dataPaths/clusterId) used in this section.
```

</TabItem>

<TabItem value='javascript'>

```javascript
// Note: Cloud volume import is not supported in milvus-sdk-node as of v3.0.6.
```

</TabItem>

<TabItem value='csharp'>

```csharp
// The value of the URL is fixed.
string CLOUD_API_ENDPOINT = "https://api.cloud.zilliz.com";
string CLUSTER_ID = "inxx-xxxxxxxxxxxxxxx";
string API_KEY = "";
string VOLUME_NAME = "my-first-volume";
string DATA_PATH = "dataPath";

using var bulkImport = new BulkImport(new BulkImportConfig
{
    Url = CLOUD_API_ENDPOINT,
    ApiKey = API_KEY
});

var resp = await bulkImport.BulkImportAsync(new BulkImportRequest
{
    CollectionName = "medium_articles",
    ClusterId = CLUSTER_ID,
    VolumeName = VOLUME_NAME,
    DataPaths = new[] { new[] { DATA_PATH } }
});

Console.WriteLine(resp);
// 0f7fe853-d93e-4681-99f2-4719c63585cc
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
--url "https://api.cloud.zilliz.com/v2/vectordb/jobs/import/create" \
--header "Authorization: Bearer ${API_KEY}" \
--header "Content-Type: application/json" \
-d '{
    "clusterId": "inxx-xxxxxxxxxxxxxxx",
    "collectionName": "medium_articles",
    "volumeName": "my-first-volume",
    "dataPaths": [
        [
            "dataPath"
        ]
    ]
}'
```

</TabItem>
</Tabs>

### 外部ストレージ経由でデータをインポートする\{#import-data-via-external-storage}



外部ストレージ経由でデータをインポートする場合は、次の手順を実行します。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# Bulk-import your data from the prepared data files
CLOUD_API_ENDPOINT = "https://api.cloud.zilliz.com"
CLUSTER_ID = "inxx-xxxxxxxxxxxxxxx"
API_KEY = ""
STORAGE_URL = ""
ACCESS_KEY = ""
SECRET_KEY = ""

res = bulk_import(
    api_key=API_KEY,
    url=CLOUD_API_ENDPOINT,
    cluster_id=CLUSTER_ID,
    collection_name="medium_articles",
    object_url=STORAGE_URL,
    access_key=ACCESS_KEY,
    secret_key=SECRET_KEY
)

print(res.json())

# Output
#
# {
#     "code": 0,
#     "data": {
#         "jobId": "9d0bc230-6b99-4739-a872-0b91cfe2515a"
#     }
# }
```

</TabItem>

<TabItem value='java'>

```java
/**
 * The value of the URL is fixed.
 */
String CLOUD_API_ENDPOINT = "https://api.cloud.zilliz.com";
String CLUSTER_ID = "inxx-xxxxxxxxxxxxxxx";
String API_KEY = "";
String STORAGE_URL = "";
String ACCESS_KEY = "";
String SECRET_KEY = "";
CloudImportRequest cloudImportRequest = CloudImportRequest.builder()
        .apiKey(API_KEY)
        .clusterId(CLUSTER_ID)
        .collectionName("medium_articles")
        .objectUrl(STORAGE_URL)
        .accessKey(ACCESS_KEY)
        .secretKey(SECRET_KEY)
        .build();
String bulkImportResult = BulkImportUtils.bulkImport(CLOUD_API_ENDPOINT, cloudImportRequest);
System.out.println(bulkImportResult);
JsonObject bulkImportObject = new Gson().fromJson(bulkImportResult, JsonObject.class);
String jobId = bulkImportObject.getAsJsonObject("data").get("jobId").getAsString();
System.out.println("Create a bulkImport task, job id: " + jobId);

// 0f7fe853-d93e-4681-99f2-4719c63585cc
```

</TabItem>

<TabItem value='go'>

```go
ctx := context.Background()

opt := bulkwriter.NewCloudBulkImportOption(
    "https://api.cloud.zilliz.com",
    "medium_articles",
    "YOUR_API_KEY",
    "YOUR_OBJECT_URL",
    "inxx-xxxxxxxxxxxxxxx",
    "YOUR_ACCESS_KEY",
    "YOUR_SECRET_KEY",
)
resp, err := bulkwriter.BulkImport(ctx, opt)
if err != nil {
    log.Fatal(err)
}
fmt.Println(resp.Data.JobID)
```

</TabItem>

<TabItem value='rust'>

```rust
// The value of the URL is fixed.
let config = BulkImportConfig::new()
    .url("https://api.cloud.zilliz.com")
    .api_key("YOUR_API_KEY");
let bulk_import = BulkImport::new(&config)?;

let request = BulkImportRequest::builder()
    .collection_name("medium_articles")
    .cluster_id("inxx-xxxxxxxxxxxxxxx")
    .object_url("YOUR_OBJECT_URL")
    .access_key("YOUR_ACCESS_KEY")
    .secret_key("YOUR_SECRET_KEY")
    .build()?;

let resp = bulk_import.bulk_import(request).await?;
println!("{:?}", resp.job_id());
```

</TabItem>

<TabItem value='c++'>

```c++
// Note: milvus::BulkImport::CreateImportJobs() implements the import REST API,
// but as of v3.0.3 it does not accept the cloud object-storage parameters
// (objectUrl/accessKey/secretKey/clusterId) used in this section.
```

</TabItem>

<TabItem value='javascript'>

```javascript
// Note: Cloud object-storage import is not supported in milvus-sdk-node as of v3.0.6.
```

</TabItem>

<TabItem value='csharp'>

```csharp
// Bulk-import your data from the prepared data files
string CLOUD_API_ENDPOINT = "https://api.cloud.zilliz.com";
string CLUSTER_ID = "inxx-xxxxxxxxxxxxxxx";
string API_KEY = "";
string STORAGE_URL = "";
string ACCESS_KEY = "";
string SECRET_KEY = "";

using var bulkImport = new BulkImport(new BulkImportConfig
{
    Url = CLOUD_API_ENDPOINT,
    ApiKey = API_KEY
});

var resp = await bulkImport.BulkImportAsync(new BulkImportRequest
{
    CollectionName = "medium_articles",
    ClusterId = CLUSTER_ID,
    ObjectUrl = STORAGE_URL,
    AccessKey = ACCESS_KEY,
    SecretKey = SECRET_KEY
});

Console.WriteLine(resp);
// {"code":0,"data":{"jobId":"9d0bc230-6b99-4739-a872-0b91cfe2515a"}}
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
     --url "https://api.cloud.zilliz.com/v2/vectordb/jobs/import/create" \
     --header "Authorization: Bearer ${API_KEY}" \
     --header "Accept: application/json" \
     --header "Content-Type: application/json" \
     -d '{
        "clusterId": "inxx-xxxxxxxxxxxxxxx",
        "collectionName": "medium_articles",
        "objectUrl": "YOUR_OBJECT_URL",
        "accessKey": "YOUR_ACCESS_KEY",
        "secretKey": "YOUR_SECRET_KEY"
    }'
```

</TabItem>
</Tabs>

<Admonition type="info" title="Notes">

データのインポートを成功させるには、ターゲットコレクションで実行中または保留中のインポートジョブが 10,000 件未満であることを確認してください。

</Admonition>

### 冪等性キーを使用してインポートリクエストを再試行する\{#retry-an-import-request-with-an-idempotency-key}

Zilliz Cloud からジョブ ID が返される前に送信リクエストがタイムアウトするか失敗した場合、同じインポートを再試行すると、重複したジョブが誤って作成される可能性があります。create-import-job エンドポイントは、オプションの `Idempotency-Key` ヘッダーを受け付けます。保持期間内に同じキーで同じリクエストを再試行すると、Zilliz Cloud は新しいジョブを作成する代わりに、最初のリクエストで作成されたジョブを返します。

インポートを再試行するときは、次のルールに従ってください。

- 論理インポートごとに 1 つの冪等性キーを生成して保存し、再試行のたびに同じキーと同じリクエストパラメーターを再利用してください。
- キーは最大 256 文字の印刷可能な ASCII 文字です。無効なキーを使用すると、リクエストはエラー 1100 で失敗します。
- Zilliz Cloud は、各重複排除レコードのスコープをターゲットクラスター、データベース、コレクションに限定し、キーを使用した最初のリクエストから起算して、デフォルトで 24 時間保持します。別のクラスター、データベース、またはコレクションに対して同じキーを再利用すると、別のレコードが作成されます。
- 保持期間内に同じキーで再試行すると、元のジョブがすでに失敗している場合でも元のジョブ ID が返され、ジョブが再実行されることはありません。再試行では元のジョブのステータスが確認されるだけで、インポートは再度実行されません。
- ジョブが失敗した後にインポートを再度実行するには、新しいキーで送信してください。保持期間が経過すると元のレコードは存在しなくなり、同じキーで再試行しても新しいジョブが作成されます。
- 返されたジョブのステータスを確認するには、後述の [インポートの進行状況を確認する](#check-import-progress) を参照してください。

Python タブの例では、pymilvus 3.0.3 以降が必要です。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
import uuid

from pymilvus.bulk_writer import bulk_import, IDEMPOTENCY_KEY_HEADER

CLOUD_API_ENDPOINT = "https://api.cloud.zilliz.com"
CLUSTER_ID = "inxx-xxxxxxxxxxxxxxx"
API_KEY = ""
STORAGE_URL = ""
ACCESS_KEY = ""
SECRET_KEY = ""
COLLECTION_NAME = "medium_articles"

# Generate one idempotency key per logical import and save it for retries.
idempotency_key = f"import-{COLLECTION_NAME}-{uuid.uuid4()}"

import_params = dict(
    api_key=API_KEY,
    url=CLOUD_API_ENDPOINT,
    cluster_id=CLUSTER_ID,
    collection_name=COLLECTION_NAME,
    object_url=STORAGE_URL,
    access_key=ACCESS_KEY,
    secret_key=SECRET_KEY,
    headers={IDEMPOTENCY_KEY_HEADER: idempotency_key},
)

# Submit the import request.
res_first = bulk_import(**import_params)
job_id_first = res_first.json()["data"]["jobId"]
print(f"First submission returned job ID: {job_id_first}")

# Retry the SAME request with the SAME idempotency key and parameters.
res_retry = bulk_import(**import_params)
job_id_retry = res_retry.json()["data"]["jobId"]
print(f"Retry returned job ID: {job_id_retry}")

if job_id_first != job_id_retry:
    print("Unexpected: the retry returned a different job ID.")
```

</TabItem>

<TabItem value='bash'>

```bash
# Generate the idempotency key once and reuse it on every retry.
IDEMPOTENCY_KEY="import-medium_articles-$(uuidgen)"

curl --request POST \
     --url "https://api.cloud.zilliz.com/v2/vectordb/jobs/import/create" \
     --header "Authorization: Bearer ${API_KEY}" \
     --header "Idempotency-Key: ${IDEMPOTENCY_KEY}" \
     --header "Accept: application/json" \
     --header "Content-Type: application/json" \
     -d '{
        "clusterId": "inxx-xxxxxxxxxxxxxxx",
        "collectionName": "medium_articles",
        "objectUrl": "YOUR_OBJECT_URL",
        "accessKey": "YOUR_ACCESS_KEY",
        "secretKey": "YOUR_SECRET_KEY"
    }'
```

</TabItem>
</Tabs>

<Admonition type="note" title="Other SDKs">

現在、Java、Go、Rust、C# の SDK バインディングは `Idempotency-Key` リクエストヘッダーを公開していません。これらの言語でインポートリクエストを冪等にするには、ヘッダーを指定して [Create Import Jobs](/reference/restful/create-import-jobs-v2) API を直接呼び出してください。

</Admonition>

上記の 2 つの呼び出しは数秒の間隔で実行されるため、同じ重複排除レコードを共有し、同じジョブ ID を返すはずです。保持期間内に 1 つのキーを再利用する再試行で異なるジョブ ID が返された場合は、再試行を中止し、次の情報を添えて Zilliz Cloud サポートに連絡してください：

- 両方のリクエストのタイムスタンプ。
- 両方のリクエストで返されたジョブ ID。
- 使用している SDK のバージョン（PyMilvus の場合は `pip show pymilvus` など）。
- API キーやストレージ認証情報などの機密値を削除したリクエストパラメーター。

### インポートの進行状況を確認する\{#check-import-progress}

指定した一括インポートジョブの進行状況を確認できます。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
## Zilliz Cloud constants
CLOUD_API_ENDPOINT = "https://api.cloud.zilliz.com"
CLUSTER_ID = "inxx-xxxxxxxxxxxxxxx"
API_KEY = ""

# Get bulk-insert job progress
resp = get_import_progress(
    api_key=API_KEY,
    url=CLOUD_API_ENDPOINT,
    cluster_id=CLUSTER_ID,
    job_id="job-01fa0e5d42cjxudhpuehyp",
)

print(json.dumps(resp.json(), indent=4))
```

</TabItem>

<TabItem value='java'>

```java
/**
 * The value of the URL is fixed.
 */
String CLOUD_API_ENDPOINT = "https://api.cloud.zilliz.com";
String CLUSTER_ID = "inxx-xxxxxxxxxxxxxxx";
String API_KEY = "";
String jobId = "job-01fa0e5d42cjxudhpuehyp";
CloudDescribeImportRequest request = CloudDescribeImportRequest.builder()
    .apiKey(API_KEY)
    .clusterId(CLUSTER_ID)
    .jobId(jobId)
    .build();
String getImportProgressResult = BulkImportUtils.getImportProgress(CLOUD_API_ENDPOINT, request);
System.out.println("Get import progress, result: " + getImportProgressResult);
```

</TabItem>

<TabItem value='go'>

```go
ctx := context.Background()

opt := bulkwriter.NewCloudGetImportProgressOption(
    "https://api.cloud.zilliz.com",
    "job-01fa0e5d42cjxudhpuehyp",
    "YOUR_API_KEY",
    "inxx-xxxxxxxxxxxxxxx",
)
resp, err := bulkwriter.GetImportProgress(ctx, opt)
if err != nil {
    log.Fatal(err)
}
fmt.Printf("%+v\n", resp.Data)
```

</TabItem>

<TabItem value='rust'>

```rust
// The value of the URL is fixed.
let config = BulkImportConfig::new()
    .url("https://api.cloud.zilliz.com")
    .api_key("YOUR_API_KEY");
let bulk_import = BulkImport::new(&config)?;

let request = GetImportProgressRequest::builder()
    .job_id("job-01fa0e5d42cjxudhpuehyp")
    .cluster_id("inxx-xxxxxxxxxxxxxxx")
    .build()?;

let resp = bulk_import.get_import_progress(request).await?;
println!("{:?}", resp);
```

</TabItem>

<TabItem value='c++'>

```c++
// Note: milvus::BulkImport::GetImportJobProgress() implements the progress API,
// but as of v3.0.3 it does not send the cloud clusterId used in this section.
```

</TabItem>

<TabItem value='javascript'>

```javascript
// Note: Cloud import progress is not supported in milvus-sdk-node as of v3.0.6.
```

</TabItem>

<TabItem value='csharp'>

```csharp
// Zilliz Cloud constants
string CLOUD_API_ENDPOINT = "https://api.cloud.zilliz.com";
string CLUSTER_ID = "inxx-xxxxxxxxxxxxxxx";
string API_KEY = "";

using var bulkImport = new BulkImport(new BulkImportConfig
{
    Url = CLOUD_API_ENDPOINT,
    ApiKey = API_KEY
});

// Get bulk-insert job progress
var resp = await bulkImport.GetImportProgressAsync(new GetImportProgressRequest
{
    JobId = "job-01fa0e5d42cjxudhpuehyp",
    ClusterId = CLUSTER_ID
});

Console.WriteLine(resp.Data);
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
     --url "https://api.cloud.zilliz.com/v2/vectordb/jobs/import/get_progress" \
     --header "Authorization: Bearer ${API_KEY}" \
     --header "Accept: application/json" \
     --header "Content-Type: application/json" \
     -d '{
        "clusterId": "inxx-xxxxxxxxxxxxxxx",
        "jobId": "job-01fa0e5d42cjxudhpuehyp"
    }'
```

</TabItem>
</Tabs>

### すべてのインポートジョブを一覧表示する\{#list-all-import-jobs}

すべての一括インポートタスクについても確認する場合は、次のように list-import-jobs API を呼び出します。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
## Zilliz Cloud constants
CLOUD_API_ENDPOINT = "https://api.cloud.zilliz.com"
CLUSTER_ID = "inxx-xxxxxxxxxxxxxxx"
API_KEY = ""

# List bulk-insert jobs
resp = list_import_jobs(
    api_key=API_KEY,
    url=CLOUD_API_ENDPOINT,
    cluster_id=CLUSTER_ID
)

print(json.dumps(resp.json(), indent=4))
```

</TabItem>

<TabItem value='java'>

```java
/**
 * The value of the URL is fixed.
 */
String CLOUD_API_ENDPOINT = "https://api.cloud.zilliz.com";
String CLUSTER_ID = "inxx-xxxxxxxxxxxxxxx";
String API_KEY = "";
CloudListImportJobsRequest listImportJobsRequest = CloudListImportJobsRequest.builder()
        .apiKey(API_KEY)
        .clusterId(CLUSTER_ID).build();
String listImportJobsResult = BulkImportUtils.listImportJobs(CLOUD_API_ENDPOINT, listImportJobsRequest);
System.out.println(listImportJobsResult);
```

</TabItem>

<TabItem value='go'>

```go
ctx := context.Background()

opt := bulkwriter.NewListImportJobsOption("https://api.cloud.zilliz.com", "")
opt.APIKey = "YOUR_API_KEY"
opt.ClusterID = "inxx-xxxxxxxxxxxxxxx"

resp, err := bulkwriter.ListImportJobs(ctx, opt)
if err != nil {
    log.Fatal(err)
}
fmt.Println(resp.Data.Records)
```

</TabItem>

<TabItem value='rust'>

```rust
// The value of the URL is fixed.
let config = BulkImportConfig::new()
    .url("https://api.cloud.zilliz.com")
    .api_key("YOUR_API_KEY");
let bulk_import = BulkImport::new(&config)?;

let request = ListImportJobsRequest::builder()
    .cluster_id("inxx-xxxxxxxxxxxxxxx")
    .build()?;

let resp = bulk_import.list_import_jobs(request).await?;
println!("{:?}", resp);
```

</TabItem>

<TabItem value='c++'>

```c++
// Note: milvus::BulkImport::ListImportJobs() implements the list-jobs API,
// but as of v3.0.3 it does not send the cloud clusterId used in this section.
```

</TabItem>

<TabItem value='javascript'>

```javascript
// Note: Cloud import-jobs listing is not supported in milvus-sdk-node as of v3.0.6.
```

</TabItem>

<TabItem value='csharp'>

```csharp
// Zilliz Cloud constants
string CLOUD_API_ENDPOINT = "https://api.cloud.zilliz.com";
string CLUSTER_ID = "inxx-xxxxxxxxxxxxxxx";
string API_KEY = "";

using var bulkImport = new BulkImport(new BulkImportConfig
{
    Url = CLOUD_API_ENDPOINT,
    ApiKey = API_KEY
});

// List bulk-insert jobs
var resp = await bulkImport.ListImportJobsAsync(new ListImportJobsRequest
{
    ClusterId = CLUSTER_ID
});

Console.WriteLine(resp.Data);
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
     --url "https://api.cloud.zilliz.com/v2/vectordb/jobs/import/list" \
     --header "Authorization: Bearer ${API_KEY}" \
     --header "Accept: application/json" \
     --header "Content-Type: application/json" \
     -d '{
        "clusterId": "inxx-xxxxxxxxxxxxxxx"
    }'
```

</TabItem>
</Tabs>


## FAQ\{#faq}

**外部ボリュームと外部ストレージからの直接インポートの違いは何ですか？**

どちらも、所有している S3 または GCS バケットからデータをインポートできます。主な違いは次のとおりです。

- 外部ボリュームでは、認証情報を管理するために [AWS S3 バケット](./integrate-with-aws-s3)、[Google Cloud Storage バケット](./integrate-with-gcp)、または [Microsoft Azure Blob Storage コンテナー](./integrate-with-azure-blob-storage) を Zilliz Cloud と統合する必要があります。認証情報は 1 回設定すると、複数のボリュームと操作で再利用されます。データエンジニアは、クラウドストレージのキーに直接アクセスする必要はありません。

- [外部ストレージからの直接インポート](./import-data-on-web-ui#remote-files-from-an-object-storage-bucket) では、インポートリクエストごとに認証情報（アクセスキーとシークレットキー）を指定する必要があります。これは 1 回限りのインポートには簡単ですが、認証情報の分離や再利用はできません。


## 関連トピック\{#related-topics}

- [ストレージオプション](./data-import-storage-options)

- [形式オプション](./data-import-format-options)

- [RESTful API を使用したデータのインポート](./import-data-via-restful-api)

- [データインポートをゼロから実践まで](./data-import-zero-to-hero)
