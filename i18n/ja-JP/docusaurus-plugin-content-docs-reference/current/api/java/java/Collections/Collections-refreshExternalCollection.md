---
title: "refreshExternalCollection() | Java"
slug: /java/java/Collections-refreshExternalCollection
sidebar_label: "refreshExternalCollection()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、外部ソースから Milvus コレクションにデータを取得するリフレッシュジョブをトリガーします。進捗状況を追跡するために `getRefreshExternalCollectionProgress()` に渡せるジョブ ID を返します。 | Java"
type: docx
token: G8JydoIzPoKb2MxASemcW2spnbe
sidebar_position: 32
keywords: 
  - 動画の重複排除
  - 動画の類似検索
  - ベクトル検索
  - 音声の類似検索
  - zilliz
  - zilliz cloud
  - クラウド
  - refreshExternalCollection()
  - javaV230
displayed_sidebar: javaSidebar

---

# refreshExternalCollection()

この操作は、外部ソースから Milvus コレクションにデータを取得するリフレッシュジョブをトリガーします。進捗状況を追跡するために `getRefreshExternalCollectionProgress()` に渡せるジョブ ID を返します。

```java
public RefreshExternalCollectionResp refreshExternalCollection(RefreshExternalCollectionReq request)
```

## リクエスト構文\{#request-syntax}

```java
refreshExternalCollection(RefreshExternalCollectionReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .externalSource(String externalSource)
    .externalSpec(JsonObject externalSpec)
    .build()
);
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    データベースの名前です。指定しない場合は、現在のデータベースがデフォルトになります。

- `collectionName(String collectionName)`

    **[必須]**

    リフレッシュするコレクションの名前です。

- `externalSource(String externalSource)`

    外部ソースの URI です。

    `externalSource` と `externalSpec` は両方指定するか、両方省略してください。両方を省略した場合、リフレッシュは永続化されたソースと仕様を再利用します。

- `externalSpec(JsonObject externalSpec)`

    `format` などの外部ソース仕様を格納する JSON オブジェクトです。`format` に指定できる値は、`parquet`、`vortex`、`lance-table`、`iceberg-table`、`milvus-table` です。`milvus-table` の場合は、`externalSource` に Milvus スナップショットメタデータ JSON のパスを設定します。たとえば、`s3://bucket/snapshots/{collection_id}/metadata/{snapshot_id}.json` です。

**戻り値の型：**

*RefreshExternalCollectionResp*

**戻り値：**

新たに開始されたリフレッシュジョブの ID を保持する **RefreshExternalCollectionResp** オブジェクトです。

- `getJobId()` (*long*)

    新たに開始されたリフレッシュジョブの数値 ID です。この値を保存し、`getRefreshExternalCollectionProgress()` で進捗状況を照会します。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Collections;
import com.google.gson.JsonObject;
import io.milvus.v2.service.utility.request.RefreshExternalCollectionReq;
import io.milvus.v2.service.utility.response.RefreshExternalCollectionResp;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with an "id" field and a "vector" field
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("my_collection")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());


// 3. Refresh an external collection backed by S3 storage
JsonObject spec = new JsonObject();
spec.addProperty("endpoint", "https://s3.amazonaws.com");
spec.addProperty("bucket", "my-bucket");
spec.addProperty("path", "data/snapshots/2026-05-01/");

RefreshExternalCollectionResp resp = client.refreshExternalCollection(
    RefreshExternalCollectionReq.builder()
        .collectionName("my_collection")
        .externalSource("s3")
        .externalSpec(spec)
        .build()
);
long jobId = resp.getJobId();
System.out.println("Started refresh job: " + jobId);
```
