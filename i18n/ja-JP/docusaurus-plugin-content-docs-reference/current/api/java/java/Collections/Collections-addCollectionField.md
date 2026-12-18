---
title: "addCollectionField() | Java"
slug: /java/java/Collections-addCollectionField
sidebar_label: "addCollectionField()"
beta: false
added_since: v2.6.x
last_modified: v3.0.1
deprecate_since: false
notebook: false
description: "この操作では、コレクションを再作成せずに、既存のコレクションに新しいスカラーフィールドまたはベクトルフィールドを追加します。既存の行には新しいフィールドの値がないため、追加するベクトルフィールドは null 許容である必要があります。 | Java"
type: docx
token: LaHmdGNGZog0JbxA8amcblpsnDR
sidebar_position: 27
keywords: 
  - milvus オープンソース
  - Milvus はどのように動作するか
  - Zilliz ベクトルデータベース
  - Zilliz データベース
  - zilliz
  - zilliz cloud
  - クラウド
  - addCollectionField()
  - javaV230
displayed_sidebar: javaSidebar

---

# addCollectionField()

この操作では、コレクションを再作成せずに、既存のコレクションに新しいスカラーフィールドまたはベクトルフィールドを追加します。既存の行には新しいフィールドの値がないため、追加するベクトルフィールドは null 許容である必要があります。

```java
public void addCollectionField(AddCollectionFieldReq request)
```

## リクエスト構文\{#request-syntax}

```java
client.addCollectionField(AddCollectionFieldReq.builder()
    .collectionName(String collectionName)
    .databaseName(String databaseName)
    .fieldName(String fieldName)
    .description(String description)
    .dataType(DataType dataType)
    .maxLength(Integer maxLength)
    .isPrimaryKey(Boolean isPrimaryKey)
    .isPartitionKey(Boolean isPartitionKey)
    .isClusteringKey(Boolean isClusteringKey)
    .autoID(Boolean autoID)
    .dimension(Integer dimension)
    .elementType(DataType elementType)
    .maxCapacity(Integer maxCapacity)
    .isNullable(Boolean isNullable)
    .elementNullable(Boolean elementNullable)
    .defaultValue(Object defaultValue)
    .enableDefaultValue(boolean enableDefaultValue)
    .enableAnalyzer(Boolean enableAnalyzer)
    .analyzerParams(Map<String, Object> analyzerParams)
    .enableMatch(Boolean enableMatch)
    .typeParams(Map<String, String> typeParams)
    .multiAnalyzerParams(Map<String, Object> multiAnalyzerParams)
    .structFields(List<CreateCollectionReq.FieldSchema> structFields)
    .addStructField(AddFieldReq addFieldReq)
    .externalField(String externalField)
    .build()
);
```

**ビルダーメソッド：**

- `collectionName(String collectionName)`

    対象コレクションの名前です。

- `databaseName(String databaseName)`

    データベースの名前です。指定しない場合は、現在のデータベースがデフォルトになります。

- `fieldName(String fieldName)`

    追加するフィールドの名前です。

- `description(String description)`

    人が読める形式のフィールドの説明です。

- `dataType(DataType dataType)`

    フィールドのデータ型です。スカラー、ベクトル、配列、JSON、および構造体関連のフィールド型は、コレクションの作成時に使用するものと同じ `DataType` 値を使用します。詳細については、[DataType](./Collections-DataType) を参照してください。

- `maxLength(Integer maxLength)`

    `DataType.VarChar` フィールドの最大文字数です。`typeParams` を介して値が指定されていない限り、VarChar フィールドでは必須です。

- `isPrimaryKey(Boolean isPrimaryKey)`

    追加するフィールドがプライマリキーであるかどうかです。

- `isPartitionKey(Boolean isPartitionKey)`

    追加するフィールドがパーティションキーであるかどうかです。

- `isClusteringKey(Boolean isClusteringKey)`

    追加するフィールドがクラスタリングキーであるかどうかです。

- `autoID(Boolean autoID)`

    プライマリキーフィールドで自動生成された ID を使用するかどうかです。デフォルトは `Boolean.FALSE` です。

- `dimension(Integer dimension)`

    ベクトルの次元数です。`DataType.FloatVector` などの固定次元ベクトルフィールドでは必須です。

- `elementType(DataType elementType)`

    配列フィールドの要素型です。詳細については、[DataType](./Collections-DataType) を参照してください。

- `maxCapacity(Integer maxCapacity)`

    配列フィールドで許可される要素の最大数です。

- `isNullable(Boolean isNullable)`

    追加するフィールドが `null` 値を受け入れるかどうかです。v3.0.1 以降では、既存のコレクションに追加するベクトルフィールドでこれを `true` に設定する必要があります。それ以外の場合、SDK は `MilvusClientException` をスローします。

- `elementNullable(Boolean elementNullable)`

    Array または ArrayOfVector 構造体のサブフィールドの内部要素を null にできるかどうかです。デフォルトは `false` です。

- `defaultValue(Object defaultValue)`

    追加するフィールドのデフォルト値です。実行時の型は `dataType` と一致する必要があります。

- `enableDefaultValue(boolean enableDefaultValue)`

    デフォルト値をサーバーに渡すかどうかです。`defaultValue(Object)` によって自動的に設定されます。動作を明示的に制御するために使用します。

- `enableAnalyzer(Boolean enableAnalyzer)`

    `DataType.VarChar` フィールドのテキスト分析を有効にするかどうかです。

- `analyzerParams(Map<String, Object> analyzerParams)`

    VarChar フィールドのアナライザー設定です。トークナイザーやフィルター設定などが含まれます。

- `enableMatch(Boolean enableMatch)`

    VarChar フィールドのキーワードマッチングを有効にするかどうかです。

- `typeParams(Map<String, String> typeParams)`

    追加のフィールド型パラメーターです。`dimension` や `maxLength` などの Dedicated ビルダーメソッドは、このマップ内の対応するエントリを上書きします。

- `multiAnalyzerParams(Map<String, Object> multiAnalyzerParams)`

    テキストフィールド用の多言語アナライザー設定です。

- `structFields(List<CreateCollectionReq.FieldSchema> structFields)`

    構造体フィールド用のネストされたフィールドスキーマです。詳細については、[FieldSchema](./Collections-FieldSchema) を参照してください。

- `addStructField(AddFieldReq addFieldReq)`

    指定されたフィールドリクエストを [FieldSchema](./Collections-FieldSchema) に変換し、構造体サブフィールドのリストに追加します。

- `externalField(String externalField)`

    コレクションが外部ソースを基盤とする場合に、この Milvus フィールドにマップされる外部ソースフィールドです。

**戻り値：**

*void*

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この例外は、この操作中に何らかのエラーが発生するとスローされます。これには、`isNullable(false)` を指定してベクトルフィールドを追加する場合や、`isNullable(true)` を設定せずにベクトルフィールドを追加する場合が含まれます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddCollectionFieldReq;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Collections;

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

// 3. Add a nullable VarChar field to the existing collection.
// The new field must be nullable so that existing rows get null values.
client.addCollectionField(AddCollectionFieldReq.builder()
        .collectionName("my_collection")
        .fieldName("text")
        .dataType(DataType.VarChar)
        .maxLength(100)
        .isNullable(true)
        .build());
```
