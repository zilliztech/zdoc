---
title: "createCollection() | Java"
slug: /java/java/Collections-createCollection
sidebar_label: "createCollection()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、既定の設定またはカスタム設定でコレクションを作成します。 | Java"
type: docx
token: LhrNdndqnoYPaZxCAMscINykno8
sidebar_position: 7
keywords: 
  - Milvus オープンソース
  - Milvus の仕組み
  - Zilliz ベクトルデータベース
  - Zilliz データベース
  - zilliz
  - zilliz cloud
  - クラウド
  - createCollection()
  - javaV230
displayed_sidebar: javaSidebar

---

# createCollection()

この操作では、既定の設定またはカスタム設定でコレクションを作成します。

```java
public void createCollection(CreateCollectionReq request)
```

## リクエスト構文\{#request-syntax}

```java
createCollection(CreateCollectionReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .description(String description)
    .dimension(Integer dimension)
    .primaryFieldName(String primaryFieldName)
    .idType(DataType idType)
    .maxLength(Integer maxLength)
    .vectorFieldName(String vectorFieldName)
    .metricType(String metricType)
    .autoID(Boolean autoID)
    .enableDynamicField(Boolean enableDynamicField)
    .numShards(Integer numShards)
    .collectionSchema(CollectionSchema collectionSchema)
    .indexParams(List<IndexParam> indexParams)
    .numPartitions(Integer numPartitions)
    .consistencyLevel(ConsistencyLevel consistencyLevel)
    .properties(final Map<String, String> properties)
    .build()
);
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    データベースの名前です。指定しない場合は、現在のデータベースが既定値になります。

- `collectionName(String collectionName)`

    対象のコレクションの名前です。

- `description(String description)`

    コレクションの説明です。既定値は `""` です。

- `dimension(Integer dimension)`

    ベクトルフィールドの次元です。

- `primaryFieldName(String primaryFieldName)`

    プライマリキーフィールドの名前です。既定値は `"id"` です。

- `idType(DataType idType)`

    プライマリキーフィールドのデータ型です。既定値は `DataType.Int64` です。詳細については、[DataType](./Collections-DataType) を参照してください。

- `maxLength(Integer maxLength)`

    varchar フィールドの最大長です。既定値は `65535` です。

- `vectorFieldName(String vectorFieldName)`

    ベクトルフィールドの名前です。既定値は `"vector"` です。

- `metricType(String metricType)`

    ベクトル類似度のメトリクスタイプです。既定値は `IndexParam.MetricType.COSINE.name()` です。

- `autoID(Boolean autoID)`

    プライマリキーの値を自動生成するかどうかを指定します。既定値は `Boolean.FALSE` です。

- `enableDynamicField(Boolean enableDynamicField)`

    動的フィールドを有効にするかどうかを指定します。既定値は `Boolean.TRUE` です。

- `numShards(Integer numShards)`

    コレクションのシャード数です。既定値は `1` です。

- `collectionSchema(CollectionSchema collectionSchema)`

    コレクション構造を定義する CollectionSchema オブジェクトです。詳細については、[CollectionSchema](./CollectionSchema-CollectionSchema) を参照してください。

- `indexParams(List<IndexParam> indexParams)`

    インデックス設定を定義する IndexParam オブジェクトのリストです。既定値は `new ArrayList<>()` です。詳細については、[IndexParam](./Management-IndexParam) を参照してください。

- `indexParam(IndexParam indexParam)`

    コレクションと同時に作成する単一のインデックスパラメーターを追加します。詳細については、[IndexParam](./Management-IndexParam) を参照してください。

- `numPartitions(Integer numPartitions)`

    コレクションのパーティション数です。

- `consistencyLevel(ConsistencyLevel consistencyLevel)`

    操作の整合性レベルです。既定値は `ConsistencyLevel.BOUNDED` です。詳細については、[ConsistencyLevel](./Collections-ConsistencyLevel) を参照してください。

- `properties(final Map<String, String> properties)`

    コレクションのプロパティのマップです。既定値は `new HashMap<>()` です。

- `property(String key, String value)`

    コレクションに単一のプロパティを追加します。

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

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with schema, when indexParams is specified, it will create index as well
int dim = 2;
String collectionName = "test";
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).description("id").build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(dim).build());

IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
CreateCollectionReq createCollectionReq = CreateCollectionReq.builder()
        .collectionName(collectionName)
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build();
client.createCollection(createCollectionReq);
```
