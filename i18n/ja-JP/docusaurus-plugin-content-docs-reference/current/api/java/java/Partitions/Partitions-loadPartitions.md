---
title: "loadPartitions() | Java"
slug: /java/java/Partitions-loadPartitions
sidebar_label: "loadPartitions()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、指定されたコレクション内のパーティションをメモリにロードします。 | Java"
type: docx
token: QHhAd0ObroZgicxARuKcOqEmnfb
sidebar_position: 6
keywords: 
  - RAG ベクトルデータベース
  - ベクトルデータベースとは
  - ベクトルデータベースとは何か
  - ベクトルデータベースの比較
  - zilliz
  - zilliz cloud
  - クラウド
  - loadPartitions()
  - javaV230
displayed_sidebar: javaSidebar

---

# loadPartitions()

この操作は、指定されたコレクション内のパーティションをメモリから解放します。

```java
public void loadPartitions(LoadPartitionsReq request)
```

## リクエスト構文\{#request-syntax}

```java
loadPartitions(LoadPartitionsReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .partitionNames(List<String> partitionNames)
    .numReplicas(Integer numReplicas)
    .sync(Boolean sync)
    .timeout(Long timeout)
    .refresh(Boolean refresh)
    .loadFields(List<String> loadFields)
    .skipLoadDynamicField(Boolean skipLoadDynamicField)
    .resourceGroups(List<String> resourceGroups)
    .build()
);
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    データベースの名前です。指定しない場合は、現在のデータベースがデフォルトになります。

- `collectionName(String collectionName)`

    対象コレクションの名前です。

- `partitionNames(List<String> partitionNames)`

    対象とするパーティション名のリストです。

- `numReplicas(Integer numReplicas)`

    ロードするレプリカ数です。

- `sync(Boolean sync)`

    操作が完了するまで同期的に待機するかどうかを指定します。

- `timeout(Long timeout)`

    タイムアウト時間（ミリ秒）です。

- `refresh(Boolean refresh)`

    新しいフィールドを含めるためにロードをリフレッシュするかどうかを指定します。

- `loadFields(List<String> loadFields)`

    ロードする特定のフィールド名のリストです。

- `skipLoadDynamicField(Boolean skipLoadDynamicField)`

    動的フィールドのロードをスキップするかどうかを指定します。

- `resourceGroups(List<String> resourceGroups)`

    負荷分散用のリソースグループ名のリストです。

**戻り値：**

*void*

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
import io.milvus.v2.service.partition.request.CreatePartitionReq;
import io.milvus.v2.service.partition.request.LoadPartitionsReq;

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
        .collectionName("test")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());


// 3. Create a partition
client.createPartition(CreatePartitionReq.builder()
        .collectionName("test")
        .partitionName("test_partition")
        .build());

// 4. Load partition in collection
LoadPartitionsReq loadPartitionsReq = LoadPartitionsReq.builder()
        .collectionName("test")
        .partitionNames(Collections.singletonList("test_partition"))
        .build();
client.loadPartitions(loadPartitionsReq);
```
