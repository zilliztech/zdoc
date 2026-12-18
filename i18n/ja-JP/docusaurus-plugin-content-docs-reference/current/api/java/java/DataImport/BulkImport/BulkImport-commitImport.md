---
title: "commitImport() | Java"
slug: /java/java/BulkImport-commitImport
sidebar_label: "commitImport()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、準備済みの一括インポートジョブをコミットします。 | Java"
type: docx
token: DFyndL57goJMr0xAcMEcVq5Lnhh
sidebar_position: 6
keywords: 
  - NLP
  - ニューラルネットワーク
  - ディープラーニング
  - ナレッジベース
  - zilliz
  - zilliz cloud
  - クラウド
  - commitImport()
  - javaV230
displayed_sidebar: javaSidebar

---

# commitImport()

準備済みの一括インポートジョブをコミットします。

```java
public static String commitImport(String url, BaseDescribeImportRequest request)
```

## リクエスト構文\{#request-syntax}

```java
// include-start milvus
MilvusDescribeImportRequest.builder()
    .apiKey(apiKey)
    .jobId(jobId)
    .build();
// include-end
// include-start zilliz
CloudDescribeImportRequest.builder()
    .apiKey(apiKey)
    .clusterId(clusterId)
    .projectId(projectId)
    .regionId(regionId)
    .jobId(jobId)
    .build();
// include-end
```

### MilvusDescribeImportRequest\{#milvusdescribeimportrequest}

Milvus デプロイでは `MilvusDescribeImportRequest` を使用します。

**ビルダーメソッド：**

- `apiKey(String apiKey)`

    認証情報です。Milvus では `userName:password` を、Zilliz Cloud では API キーを使用します。

- `jobId(String jobId)`

    コミットするインポートジョブの識別子です。

**戻り値の型：**

*String*

**戻り値：**

インポートエンドポイントによって返される JSON レスポンスボディです。

**例外：**

- **Exception**

    リクエストの検証、トランスポート、またはサーバーでの実行に失敗した場合にスローされます。正確な失敗理由を特定するには、例外メッセージを確認してください。

## 例\{#example}

Milvus に対して commitImport() を実行する例を示します。

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.bulkwriter.request.import_.MilvusImportRequest;
import io.milvus.bulkwriter.restful.BulkImportUtils;
import java.util.Arrays;
import java.util.Collections;
import io.milvus.bulkwriter.request.describe.MilvusDescribeImportRequest;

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

// 2. Start an import job and get its job ID
MilvusImportRequest importRequest = MilvusImportRequest.builder()
    .collectionName("books")
    .files(Arrays.asList(Arrays.asList("bulk_data/books.parquet")))
    .apiKey("YOUR_CLUSTER_TOKEN")
    .build();
String importResp = BulkImportUtils.bulkImport("YOUR_CLUSTER_ENDPOINT", importRequest);
String jobId = new com.google.gson.JsonParser().parse(importResp).getAsJsonObject()
        .getAsJsonObject("data").get("jobId").getAsString();


// 3. Commit the import job
String response = BulkImportUtils.commitImport("YOUR_CLUSTER_ENDPOINT",
    MilvusDescribeImportRequest.builder()
        .apiKey("YOUR_CLUSTER_TOKEN")
        .jobId(jobId)
        .build());
```
