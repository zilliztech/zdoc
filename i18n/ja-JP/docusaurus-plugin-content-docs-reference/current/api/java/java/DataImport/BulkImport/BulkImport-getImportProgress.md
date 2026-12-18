---
title: "getImportProgress() | Java"
slug: /java/java/BulkImport-getImportProgress
sidebar_label: "getImportProgress()"
beta: false
added_since: v2.5.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "Milvus または Zilliz Cloud の一括インポートジョブの現在の状態と進捗を取得します。 | Java"
type: docx
token: OFZ3dUGwmoarOBx6FHScZwwtn8f
sidebar_position: 3
keywords: 
  - ディープラーニング
  - ナレッジベース
  - 自然言語処理
  - AI チャットボット
  - zilliz
  - zilliz cloud
  - クラウド
  - getImportProgress()
  - javaV230
displayed_sidebar: javaSidebar

---

# getImportProgress()

この操作では、指定した一括インポートジョブの進捗を取得します。

```java
public static String getImportProgress(String url, BaseDescribeImportRequest request)
```

## リクエスト構文\{#request-syntax}

```java
bulkImport.getImportProgress(
    url,
    request
)
```

**パラメーター:**

- **url** (*String*)

    接続先の Milvus インスタンスのエンドポイントです。

- **request** (*[BaseDescribeImportRequest](./BulkImport-getImportProgress)*)

    **BaseImportRequest** のインスタンスです。

**戻り値の型:**

*String*

**戻り値:**

指定したインポートジョブの進捗です。

## BaseDescribeImportRequest\{#basedescribeimportrequest}

**BaseDescribeImportRequest** のインスタンスは、**MilvusDescribeImportRequest** に実装されています。

### MilvusDescribeImportRequest\{#milvusdescribeimportrequest}

```java
MilvusDescribeImportRequest.builder()
    .jobId(String jobId)
    .apiKey(String apiKey)
    .build()
```

**ビルダーメソッド:**

- `jobId(String jobId)`

    既存のインポートジョブの ID です。

- `apiKey(String apiKey)`

    認証情報です。Milvus の場合は `userName:password` を、Zilliz Cloud の場合は API キーを使用します。

**例外:**

- **Exception**

    リクエストの検証、トランスポート、またはサーバーでの実行に失敗した場合にスローされます。正確な失敗理由については、例外メッセージを確認してください。

## 例\{#example}

Milvus で作成されたジョブのインポート進捗を取得します。

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Arrays;
import java.util.Collections;
import io.milvus.bulkwriter.request.import_.MilvusImportRequest;
import io.milvus.bulkwriter.request.describe.MilvusDescribeImportRequest;
import io.milvus.bulkwriter.restful.BulkImportUtils;

// 1. Set up a client and create a collection
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(4).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("books")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 2. Import data files and get the job ID from the response
MilvusImportRequest importRequest = MilvusImportRequest.builder()
    .collectionName("books")
    .files(Arrays.asList(Arrays.asList("bulk_data/books.parquet")))
    .apiKey("YOUR_CLUSTER_TOKEN")
    .build();
String importResp = BulkImportUtils.bulkImport("YOUR_CLUSTER_ENDPOINT", importRequest);
String jobId = new com.google.gson.JsonParser().parse(importResp).getAsJsonObject()
        .getAsJsonObject("data").get("jobId").getAsString();

// 3. Query the import progress by job ID
MilvusDescribeImportRequest request = MilvusDescribeImportRequest.builder()
    .jobId(jobId)
    .apiKey("YOUR_CLUSTER_TOKEN")
    .build();
String response = BulkImportUtils.getImportProgress("YOUR_CLUSTER_ENDPOINT", request);
```
