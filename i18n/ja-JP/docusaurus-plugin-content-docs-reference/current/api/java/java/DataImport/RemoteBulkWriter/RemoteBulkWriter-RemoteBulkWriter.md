---
title: "RemoteBulkWriter | Java"
slug: /java/java/RemoteBulkWriter-RemoteBulkWriter
sidebar_label: "RemoteBulkWriter"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "RemoteBulkWriter インスタンスは、Milvus が認識できる形式で生データを AWS S3 互換バケットに書き込みます。 | Java"
type: docx
token: JETLdPGdboaeksx2o7acgo8lnMc
sidebar_position: 5
keywords: 
  - Zilliz データベース
  - 非構造化データ
  - ベクトルデータベース
  - IVF
  - zilliz
  - zilliz cloud
  - クラウド
  - RemoteBulkWriter
  - javaV230
displayed_sidebar: javaSidebar

---

import Admonition from '@theme/Admonition';

# RemoteBulkWriter

**RemoteBulkWriter** インスタンスは、Milvus が認識できる形式で生データを AWS S3 互換バケットに書き込みます。

```java
io.milvus.bulkwriter.RemoteBulkWriter
```

## コンストラクター\{#constructor}

**スキーマ**、**remote_path**、**connect_param** などの一連のパラメーターを使用して、**RemoteBulkWriter** インスタンスを構築します。

<Admonition type="info" icon="📘" title="Notes">

**RemoteBulkWriter** オブジェクトは、生データを Milvus が認識できる形式に書き換えて AWS S3 互換バケットまたは Microsoft Azure Blob Storage バケットに書き込むためのものです。

</Admonition>

```java
public RemoteBulkWriter(RemoteBulkWriterParam bulkWriterParam)
```

**パラメーター：**

- **bulkWriterParam** (*RemoteBulkWriterParam*)

    [RemoteBulkWriterParam](./RemoteBulkWriter-RemoteBulkWriter) インスタンスです。

## RemoteBulkWriterParam\{#remotebulkwriterparam}

**RemoteBulkWriterParam** を使用すると、**RemoteBulkWriter** インスタンスのプロパティを 1 か所で設定できるため、**RemoteBulkWriter** クラスをインスタンス化できます。

```java
RemoteBulkWriterParam.newBuilder()
    .withCollectionSchema(CreateCollectionReq.CollectionSchema collectionSchema)
    .withConnectParam(StorageConnectParam connectParam)
    .withRemotePath(String remotePath)
    .withChunkSize(long chunkSize)
    .withFileType(BulkFileType fileType)
    .withConfig(String key, Object val)
    .build()
```

**ビルダーメソッド：**

- `withCollectionSchema(CreateCollectionReq.CollectionSchema collectionSchema)`

    [CollectionSchema](./CollectionSchema-CollectionSchema) をインスタンス化して定義される、対象コレクションのスキーマです。

- `withConnectParam(StorageConnectParam connectParam)`

    [StorageConnectParam](./RemoteBulkWriter-RemoteBulkWriter) をインスタンス化して定義される、リモートバケットへの接続に使用するパラメーターです。

- `withRemotePath(String remotePath)`

    書き換えられたデータを格納するディレクトリーのパスです。

- `withChunkSize(long chunkSize)`

    ファイルセグメントの最大サイズです。生データを書き換える際、Milvus はデータをセグメントに分割します。

    デフォルト値は **536,870,912** バイト（**512 MB**）です。

    <Admonition type="info" icon="📘" title="Notes">

    BulkWriter がデータをセグメント化する方法は、対象のファイルタイプによって異なります。

    生成されたファイルが指定したセグメントサイズを超える場合、BulkWriter は複数のファイルを作成し、各ファイルがセグメントサイズを超えないように連番を付けて名前を付けます。

    </Admonition>

- `withFileType(BulkFileType fileType)`

    出力ファイルの種類です。指定可能なオプションは [BulkFileType](./DataImport-BulkFileType) に一覧表示されています。

- `withConfig(String key, Object val)`

    CSV ファイルを処理するための任意の設定を指定するディクショナリーです。このパラメーターは、`withFileType()` で `fileType` を `CSV` に設定した場合にのみ適用されます。ディクショナリーには、以下のゲッターが含まれています。

    - **sep** (*string*)

        CSV ファイルの区切り文字です。値は長さ 1 の文字列である必要があり、デフォルトは `","` です。次の文字列は使用できません：`"\0"`、`"\n"`、`"\r"`、`"""`。

    - **nullkey** (*string*)

        null 値を表す特殊な文字列です。値のデフォルトは空文字列 `""` です。

## StorageConnectParam\{#storageconnectparam}

**StorageConnectParam** は、**AzureConnectParam** と **S3ConnectParam** に実装されています。

### AzureConnectParam\{#azureconnectparam}

**AzureConnectParam** は、Microsoft Azure Blob Storage コンテナーに接続するためのパラメーターを準備します。

```java
AzureConnectParam.newBuilder()
    .withContainerName(String containerName)
    .withConnStr(String connStr)
    .withAccountUrl(String accountUrl)
    .withCredential(TokenCrendtial credential)
    .build()
```

**ビルダーメソッド：**

- `withContainerName(String containerName)`

    接続先のリモート Azure Blob Storage コンテナーの名前です。

- `withConnStr(String connStr)`

    Azure Storage アカウントへの接続文字列です。この接続文字列は、account_url と認証情報に解析できます。接続文字列を生成するには、[このリンク](https://learn.microsoft.com/en-us/azure/storage/common/storage-configure-connection-string) を参照してください。

- `withAccountUrl(String accountUrl)`

    `https://<storage-account>.blob.core.windows.net` のような形式の文字列です。詳細については、[このリンク](https://learn.microsoft.com/en-us/azure/storage/common/storage-account-overview) を参照してください。

- `withCredential(TokenCrendtial credential)`

    アカウントのアクセスキーです。詳細については、[このリンク](https://learn.microsoft.com/en-us/azure/storage/common/storage-account-keys-manage?tabs=azure-portal#view-account-access-keys) を参照してください。

### S3ConnectParam\{#s3connectparam}

S3ConnectParam は、S3 互換のオブジェクトストレージバケットに接続するためのパラメーターを準備します。

```java
S3ConnectParam.newBuilder()
    .withCloudName(String cloudName)
    .withBucketName(String bucketName)
    .withEndpoint(String endpoint)
    .withAccessKey(String accessKey)
    .withSecretKey(String secretKey)
    .withSessionToken(String sessionToken)
    .withRegion(String region)
    .withHttpClient(OkHttpClient httpClient)
    .build()
```

**ビルダーメソッド：**

- `withCloudName(String cloudName)`

    S3 互換のオブジェクトストレージサービスを提供するクラウドプロバイダーです。指定可能なオプションは次のとおりです。

    - **MINIO** (MinIO)

    - **AWS** (AWS S3)

    - **GCP** (GCP Cloud Storage)

    - **ALI** (Alibaba Cloud OSS)

    - **TC** (Tencent Cloud COS)

- `withBucketName(String bucketName)`

    接続先のリモートバケットの名前です。

- `withEndpoint(String endpoint)`

    AWS S3 互換サービスの URL です。

    値には、MinIO サービスの URL または任意の AWS S3 互換パブリックサービスの URL を指定できます。

- `withAccessKey(String accessKey)`

    指定したバケットへのアクセスを認証するために使用するアクセスキー（ユーザー ID）です。

- `withSecretKey(String secretKey)`

    指定したバケットへのアクセスを認証するために使用する secret_key（パスワード）です。

- `withSessionToken(String sessionToken)`

    AWS S3 互換サービスにおけるアカウントのセッショントークンです。

- `withRegion(String region)`

    バケットが存在するリージョンの名前または ID です。

- `withHttpClient(OkHttpClient httpClient)`

    OkHttp クライアントを使用して、AWS S3 互換サービスへのセキュアな（TLS）接続を確立するかどうかです。

## 例\{#example}

```java
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import io.milvus.bulkwriter.RemoteBulkWriter;
import io.milvus.bulkwriter.RemoteBulkWriterParam;
import io.milvus.bulkwriter.common.clientenum.BulkFileType;
import io.milvus.bulkwriter.common.clientenum.CloudStorage;
import io.milvus.bulkwriter.connect.S3ConnectParam;
import io.milvus.bulkwriter.connect.StorageConnectParam;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;

// 1. Define the collection schema
CreateCollectionReq.CollectionSchema collectionSchema = CreateCollectionReq.CollectionSchema.builder().build();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(4).build());

// 2. Configure the storage connection
StorageConnectParam connectParam = S3ConnectParam.newBuilder()
        .withEndpoint("http://localhost:9000")
        .withCloudName(CloudStorage.MINIO.getCloudName())
        .withBucketName("a-bucket")
        .withAccessKey("minioadmin")
        .withSecretKey("minioadmin")
        .withRegion("us-east-1")
        .build();

// 3. Configure the RemoteBulkWriter
RemoteBulkWriterParam bulkWriterParam = RemoteBulkWriterParam.newBuilder()
        .withCollectionSchema(collectionSchema)
        .withRemotePath("bulk_data")
        .withFileType(BulkFileType.PARQUET)
        .withChunkSize(512 * 1024 * 1024)
        .withConnectParam(connectParam)
        .withConfig("sep", "|") // only take effect for CSV file
        .build();

try (RemoteBulkWriter remoteBulkWriter = new RemoteBulkWriter(bulkWriterParam)) {
    // 4. Append rows
    Gson gson = new Gson();
    for (int i = 0; i < 100; i++) {
        JsonObject row = new JsonObject();
        row.addProperty("id", (long) i);
        row.add("vector", gson.toJsonTree(new float[]{i * 0.1f, i * 0.2f, i * 0.3f, i * 0.4f}));
        remoteBulkWriter.appendRow(row);
    }

    // 5. Commit and collect the remote files
    remoteBulkWriter.commit(false);
    java.util.List<java.util.List<String>> batchFiles = remoteBulkWriter.getBatchFiles();
    System.out.println("Remote writer done! output remote files: " + batchFiles);
}

```
