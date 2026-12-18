---
title: "addCollectionStructField() | Java"
slug: /java/java/Collections-addCollectionStructField
sidebar_label: "addCollectionStructField()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、既存のコレクションに構造体フィールドを追加します。コレクションの作成後に、構造化配列フィールドでコレクションのスキーマを拡張するために使用します。 | Java"
type: docx
token: RQT1dGVPloPOLAx8G2mcifFEnCc
sidebar_position: 37
keywords: 
  - コサイン距離
  - ベクトルデータベースとは
  - vectordb
  - マルチモーダルベクトルデータベース検索
  - zilliz
  - zilliz cloud
  - クラウド
  - addCollectionStructField()
  - javaV230
displayed_sidebar: javaSidebar

---

# addCollectionStructField()

この操作は、既存のコレクションに構造体フィールドを追加します。コレクションの作成後に、構造化配列フィールドでコレクションのスキーマを拡張するために使用します。

```java
public void addCollectionStructField(AddCollectionStructFieldReq request)
```

## リクエスト構文\{#request-syntax}

```java
addCollectionStructField(AddCollectionStructFieldReq.builder()
    .collectionName(String collectionName)
    .databaseName(String databaseName)
    .fieldName(String fieldName)
    .description(String description)
    .maxCapacity(Integer maxCapacity)
    .nullable(Boolean nullable)
    .structFields(List<CreateCollectionReq.FieldSchema> structFields)
    .typeParams(Map<String, String> typeParams)
    .externalField(String externalField)
    .build());
```

**ビルダーメソッド：**

- `collectionName(String collectionName)`

    対象のコレクション名です。

- `databaseName(String databaseName)`

    コレクションを格納しているデータベースです。このフィールドを省略すると、現在のデータベースが使用されます。

- `fieldName(String fieldName)`

    追加する構造体配列フィールドの名前です。

- `description(String description)`

    新しいフィールドの、人が読める形式の説明です。

- `maxCapacity(Integer maxCapacity)`

    各行で許可される構造体要素の最大数です。

- `nullable(Boolean nullable)`

    構造体フィールドに null を指定できるかどうかです。

- `structFields(List<CreateCollectionReq.FieldSchema> structFields)`

    各構造体要素に含まれるスカラーフィールドまたはベクトルフィールドです。詳細については、[FieldSchema](./Collections-FieldSchema) を参照してください。

- `addStructField(AddFieldReq addFieldReq)`

    指定されたフィールドリクエストを構造体サブフィールドに変換し、構造体フィールド定義に追加します。

- `typeParams(Map<String, String> typeParams)`

    構造体フィールド用にサーバーへ渡される追加の型パラメーターです。

- `typeParam(String key, String value)`

    構造体フィールドに単一の型パラメーターを追加します。

- `externalField(String externalField)`

    コレクションが外部ソースを基盤とする場合に、この構造体配列フィールドにマップされる外部ソースフィールドです。この設定は、コレクションが外部ソースを宣言している場合にのみ適用されます。

**戻り値：**

*void*

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この例外は、検証が失敗した場合、またはサーバーがこの操作についてエラーを返した場合にスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Collections;
import io.milvus.v2.service.collection.request.AddCollectionStructFieldReq;
import java.util.Arrays;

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
        .collectionName("books")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());


// 3. Add a struct field to the collection
client.addCollectionStructField(AddCollectionStructFieldReq.builder()
    .collectionName("books")
    .fieldName("metadata")
    .maxCapacity(8)
    .nullable(true)
    .structFields(Arrays.asList(
        CreateCollectionReq.FieldSchema.builder()
            .name("author")
            .dataType(DataType.VarChar)
            .maxLength(256)
            .build()))
    .build());
```

{/* category: Collections; action: CREATE; addedSince: v3.0.x */}
