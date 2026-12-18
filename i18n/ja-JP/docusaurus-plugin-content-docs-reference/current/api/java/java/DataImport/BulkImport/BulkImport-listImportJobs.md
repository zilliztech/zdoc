---
title: "listImportJobs() | Java"
slug: /java/java/BulkImport-listImportJobs
sidebar_label: "listImportJobs()"
beta: false
added_since: v2.5.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "Milvus または Zilliz Cloud の一括インポートジョブを一覧表示します。 | Java"
type: docx
token: KZc2dLt74oh6VzxS4EYc7cEsn3d
sidebar_position: 4
keywords: 
  - Milvus ベクトルデータベース
  - Zilliz Cloud
  - Milvus とは
  - Milvus データベース
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - listImportJobs()
  - javaV230
displayed_sidebar: javaSidebar

---

# listImportJobs()

この操作では、指定したコレクションに関する既存のすべてのインポートジョブを一覧表示します。

```java
public static String listImportJobs(String url, BaseListImportJobsRequest request)
```

## リクエスト構文\{#request-syntax}

```java
bulkImport.listImportJobs(
    url,
    request
)
```

**パラメーター:**

- **url** (*String*)

    接続先の Milvus インスタンスのエンドポイントです。

- **request** (*[BaseListImportRequest](./BulkImport-listImportJobs)*)

    **BaseImportRequest** のインスタンスです。

**戻り値の型:**

*String*

**戻り値:**

指定したコレクションのインポートジョブ ID のリストです。

## BaseListImportRequest\{#baselistimportrequest}

**BaseListImportRequest** のインスタンスは、**MilvusListImportRequest** に実装されています。

### MilvusListImportRequest\{#milvuslistimportrequest}

```java
MilvusListImportRequest.builder()
    .collectionName(String collectionName)
    .dbName(String dbName)
    .apiKey(String apiKey)
    .build()
```

**ビルダーメソッド:**

- `collectionName(String collectionName)`

    この操作の対象となるコレクションの名前です。

- `dbName(String dbName)`

    この操作の対象となるデータベースの名前です。

- `apiKey(String apiKey)`

    認証情報です。Milvus の場合は `userName:password` を、Zilliz Cloud の場合は API キーを使用します。

**例外:**

- **Exception**

    リクエストの検証、トランスポート、またはサーバーでの実行に失敗した場合にスローされます。正確な失敗理由については、例外メッセージを確認してください。

## 例\{#example}

Milvus でコレクションのインポートジョブを一覧表示します。

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Arrays;
import java.util.Collections;
import io.milvus.bulkwriter.request.list.MilvusListImportJobsRequest;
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

// 2. List the import jobs of the collection
MilvusListImportJobsRequest request = MilvusListImportJobsRequest.builder()
    .dbName("default")
    .collectionName("books")
    .apiKey("YOUR_CLUSTER_TOKEN")
    .build();
String response = BulkImportUtils.listImportJobs("YOUR_CLUSTER_ENDPOINT", request);
```
