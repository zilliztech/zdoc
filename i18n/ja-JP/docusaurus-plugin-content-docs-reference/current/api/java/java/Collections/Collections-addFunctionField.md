---
title: "addFunctionField() | Java"
slug: /java/java/Collections-addFunctionField
sidebar_label: "addFunctionField()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、関数ベースのフィールドと、明示的に設定されたバインドインデックスを、既存の Milvus 3.0 コレクションに追加します。 | Java"
type: docx
token: GTZHdG3fMoBZi0x23BNctsO7nEE
sidebar_position: 38
keywords: 
  - ベクトルストア
  - オープンソースのベクトルデータベース
  - ベクトルインデックス
  - オープンソースのベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - addFunctionField()
  - javaV230
displayed_sidebar: javaSidebar

---

# addFunctionField()

関数ベースのフィールドと、明示的に設定されたバインドインデックスを、既存の Milvus 3.0 コレクションに追加します。

```java
public void addFunctionField(AddFunctionFieldReq request)
```

## リクエスト構文\{#request-syntax}

```java
AddFunctionFieldReq.builder()
    .collectionName(collectionName)
    .databaseName(databaseName)
    .fieldName(fieldName)
    .description(description)
    .dataType(dataType)
    .maxLength(maxLength)
    .isPrimaryKey(isPrimaryKey)
    .isPartitionKey(isPartitionKey)
    .isClusteringKey(isClusteringKey)
    .autoID(autoID)
    .dimension(dimension)
    .elementType(elementType)
    .maxCapacity(maxCapacity)
    .isNullable(isNullable)
    .elementNullable(elementNullable)
    .defaultValue(defaultValue)
    .enableDefaultValue(enableDefaultValue)
    .enableAnalyzer(enableAnalyzer)
    .analyzerParams(analyzerParams)
    .enableMatch(enableMatch)
    .typeParams(typeParams)
    .multiAnalyzerParams(multiAnalyzerParams)
    .structFields(structFields)
    .addStructField(addFieldReq)
    .externalField(externalField)
    .function(function)
    .indexParam(indexParam)
    .build();
```

**ビルダーメソッド：**

- `collectionName(String collectionName)`

    対象コレクションの名前です。

- `databaseName(String databaseName)`

    データベースの名前です。省略時のデフォルトは、現在のデータベースです。

- `fieldName(String fieldName)`

    追加する関数出力フィールドの名前です。

- `description(String description)`

    新しいフィールドの、人が読める形式の説明です。

- `dataType(DataType dataType)`

    新しい関数出力フィールドのデータ型です。詳細については、[DataType](./Collections-DataType) を参照してください。

- `maxLength(Integer maxLength)`

    可変長フィールドの最大長です。

- `isPrimaryKey(Boolean isPrimaryKey)`

    新しいフィールドがプライマリキーであるかどうかです。

- `isPartitionKey(Boolean isPartitionKey)`

    新しいフィールドがパーティションキーであるかどうかです。

- `isClusteringKey(Boolean isClusteringKey)`

    新しいフィールドがクラスタリングキーであるかどうかです。

- `autoID(Boolean autoID)`

    プライマリキーフィールドが自動生成 ID を使用するかどうかです。デフォルトは `Boolean.FALSE` です。

- `dimension(Integer dimension)`

    ベクトルフィールドの次元数です。

- `elementType(DataType elementType)`

    配列フィールド内の要素のデータ型です。詳細については、[DataType](./Collections-DataType) を参照してください。

- `maxCapacity(Integer maxCapacity)`

    配列フィールドに含めることができる要素の最大数です。

- `isNullable(Boolean isNullable)`

    フィールドが null 値を受け入れるかどうかです。

- `elementNullable(Boolean elementNullable)`

    Array または ArrayOfVector 構造体のサブフィールドの内部要素を null にできるかどうかです。デフォルトは `false` です。

- `defaultValue(Object defaultValue)`

    スカラーフィールドのデフォルト値です。

- `enableDefaultValue(boolean enableDefaultValue)`

    デフォルト値をサーバーに渡すかどうかです。`defaultValue(Object)` によって自動的に設定されます。動作を明示的に制御する場合に使用します。

- `enableAnalyzer(Boolean enableAnalyzer)`

    フィールドに対してテキスト分析を有効にするかどうかです。

- `analyzerParams(Map<String, Object> analyzerParams)`

    フィールドのアナライザー設定です。

- `enableMatch(Boolean enableMatch)`

    フィールドのテキストマッチングを有効にするかどうかです。

- `typeParams(Map<String, String> typeParams)`

    フィールド型の追加パラメーターです。

- `multiAnalyzerParams(Map<String, Object> multiAnalyzerParams)`

    テキストフィールド用の多言語アナライザー設定です。

- `structFields(List<CreateCollectionReq.FieldSchema> structFields)`

    構造体フィールドのネストされたフィールドスキーマです。詳細については、[FieldSchema](./Collections-FieldSchema) を参照してください。

- `addStructField(AddFieldReq addFieldReq)`

    指定されたフィールドリクエストを [FieldSchema](./Collections-FieldSchema) に変換し、構造体サブフィールドのリストに追加します。

- `externalField(String externalField)`

    コレクションが外部ソースを基盤とする場合に、この Milvus フィールドにマップされる外部ソースフィールドです。

- `function(CreateCollectionReq.Function function)`

    関数定義です。fieldName と一致する出力を1つだけ持つ必要があります。詳細については、[Function](./Function-Function) を参照してください。

- `indexParam(IndexParam indexParam)`

    バインドされたインデックスの設定です。同じフィールドと、None または AUTOINDEX 以外の明示的なインデックスタイプを使用する必要があります。詳細については、[IndexParam](./Management-IndexParam) を参照してください。

**戻り値：**

*void*

この操作は値を返しません。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    リクエストの検証、トランスポート、またはサーバーでの実行が失敗した場合にスローされます。正確な失敗理由については、例外メッセージを確認してください。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Collections;
import io.milvus.common.clientenum.FunctionType;
import io.milvus.v2.service.collection.request.AddFunctionFieldReq;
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
        .collectionName("books")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());


// 3. Add a BM25 function field (requires StorageV3 enabled on the server)
CreateCollectionReq.Function bm25Function = CreateCollectionReq.Function.builder()
    .name("bm25")
    .functionType(FunctionType.BM25)
    .inputFieldNames(Collections.singletonList("text"))
    .outputFieldNames(Collections.singletonList("sparse"))
    .build();

IndexParam sparseIndex = IndexParam.builder()
    .fieldName("sparse")
    .indexName("sparse_idx")
    .indexType(IndexParam.IndexType.SPARSE_INVERTED_INDEX)
    .metricType(IndexParam.MetricType.BM25)
    .build();

client.addFunctionField(AddFunctionFieldReq.builder()
    .collectionName("books")
    .fieldName("sparse")
    .dataType(DataType.SparseFloatVector)
    .function(bm25Function)
    .indexParam(sparseIndex)
    .build());
```
