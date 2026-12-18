---
title: "FieldSchema | Java"
slug: /java/java/Collections-FieldSchema
sidebar_label: "FieldSchema"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "FieldSchema インスタンスは、コレクション内の特定のフィールドのデータ型と関連属性を定義します。 | Java"
type: docx
token: ZwKPdk2rzoQUU7xm4CHcPiZqnjh
sidebar_position: 33
keywords: 
  - LLMs
  - 機械学習
  - RAG
  - NLP
  - zilliz
  - zilliz cloud
  - クラウド
  - FieldSchema
  - javaV230
displayed_sidebar: javaSidebar

---

# FieldSchema

**FieldSchema** インスタンスは、コレクション内の特定のフィールドのデータ型と関連属性を定義します。

```java
io.milvus.v2.service.collection.request.CreateCollectionReq.FieldSchema
```

## コンストラクター\{#constructor}

フィールド名、データ型、その他のパラメーターを定義して、フィールドのスキーマを構築します。

```java
CreateCollectionReq.FieldSchema.builder()
    .name(String name)
    .description(String description)
    .dataType(DataType dataType)
    .maxLength(Integer maxLength)
    .dimension(Integer dimension)
    .isPrimaryKey(Boolean isPrimaryKey)
    .isPartitionKey(Boolean isPartitionKey)
    .isClusteringKey(Boolean isClusteringKey)
    .autoID(Boolean autoID)

    .elementType(DataType elementType)
    .maxCapacity(Integer maxCapacity)

    .isNullable(Boolean isNullable)
    .elementNullable(Boolean elementNullable)
    .defaultValue(Object defaultValue)
    .enableAnalyzer(Boolean enableAnalyzer)
    .analyzerParams(Map<String, Object> analyzerParams)
    .enableMatch(Boolean enableMatch)
    .typeParams(Map<String, String> typeParams)
    .multiAnalyzerParams(Map<String, Object> multiAnalyzerParams)
    .externalField(String externalField)
    .build();
```

**ビルダーメソッド：**

- `name(String name)`

    フィールドの名前です。

- `description(String description)`

    フィールドの説明です。

- `dataType(DataType dataType)`

    フィールドのデータ型です。異なるフィールドのデータ型を選択する際は、次のオプションから選択できます。プライマリキーフィールドでは **DataType.Int64** または **DataType.VarChar** を使用します。スカラーフィールドでは **DataType.Bool**、**DataType.Int8**、**DataType.Int16**、**DataType.Int32**、**DataType.Int64**、**DataType.Float**、**DataType.Double**、**DataType.VarChar**、**DataType.JSON**、または **DataType.Array** から選択します。ベクトルフィールドでは **DataType.BinaryVector** または **DataType.FloatVector** を選択します。詳細については、[DataType](./Collections-DataType) を参照してください。

- `maxLength(Integer maxLength)`

    値に含めることができる最大文字数です。このフィールドの **[dataType](./Collections-DataType)** が **DataType.VarChar** に設定されている場合、必須です。

- `dimension(Integer dimension)`

    値が持つべき次元数です。このフィールドの **[dataType](./Collections-DataType)** が **DataType.FloatVector** に設定されている場合、必須です。

- `isPrimaryKey(Boolean isPrimaryKey)`

    現在のフィールドがプライマリフィールドであるかどうかです。**True** に設定すると、現在のフィールドがプライマリフィールドになります。

- `isPartitionKey(Boolean isPartitionKey)`

    現在のフィールドがパーティションキーフィールドであるかどうかです。**True** に設定すると、現在のフィールドがパーティションキーになります。

- `isClusteringKey(Boolean isClusteringKey)`

    現在のフィールドがクラスタリングキーであるかどうかです。クラスタリングキーは、ディスク上のセグメントのグループ化を制御し、このフィールドでフィルタリングするクエリを高速化します。

- `autoID(Boolean autoID)`

    プライマリフィールドを自動インクリメントするかどうかです。**True** に設定すると、プライマリフィールドが自動インクリメントされます。この場合、エラーを防ぐため、挿入するデータにプライマリフィールドを含めないでください。このパラメーターは、**isPrimaryKey** が **True** に設定されているフィールドに設定してください。

- `elementType(DataType elementType)`

    配列フィールド内の要素のデータ型です。このフィールドの **[dataType](./Collections-DataType)** が **DataType.Array** に設定されている場合、必須です。セルフホスト型 Milvus でのみ利用できます。

- `maxCapacity(Integer maxCapacity)`

    配列フィールドに含めることができる要素の最大数です。このフィールドの **[dataType](./Collections-DataType)** が **DataType.Array** に設定されている場合、必須です。セルフホスト型 Milvus でのみ利用できます。

- `isNullable(Boolean isNullable)`

    このフィールドで `null` 値を使用できます。デフォルト：`false`。詳細については、Nullable & Default を参照してください。

- `elementNullable(Boolean elementNullable)`

    Array または ArrayOfVector 構造体のサブフィールドの内部要素を null にできるかどうかです。デフォルト：`false`。詳細については、[addField()](./CollectionSchema-addField) を参照してください。

- `defaultValue(Object defaultValue)`

    挿入時にフィールドが存在しない場合に使用されるデフォルト値を設定します。実行時の型は `dataType` と一致する必要があります。

- `enableAnalyzer(Boolean enableAnalyzer)`

    指定した `VARCHAR` フィールドのテキスト分析を有効にするかどうかです。`true` に設定すると、Milvus はフィールドのテキストコンテンツをトークン化してフィルタリングするテキストアナライザーを使用します。全文検索に必要です。

- `analyzerParams(Map<String, Object> analyzerParams)`

    `DataType.VarChar` フィールドごとのアナライザー構成（トークナイザー、フィルター）です。`enableAnalyzer` と組み合わせて使用します。

- `enableMatch(Boolean enableMatch)`

    指定した `VARCHAR` フィールドのキーワードマッチングを有効にするかどうかです。`true` の場合、Milvus はフィールドに転置インデックスを作成し、キーワードを迅速かつ効率的に検索できるようにします。`enableMatch` は `enableAnalyzer` と連携して、構造化された用語ベースのテキスト検索を提供します。

- `typeParams(Map<String, String> typeParams)`

    専用のビルダーメソッドとして公開されていない、型ごとの汎用パラメーターです。指定すると、ここでの値が上記で設定した対応するパラメーター値を上書きします。

- `multiAnalyzerParams(Map<String, Object> multiAnalyzerParams)`

    テキストフィールドに複数のアナライザーを構成し、このテキストフィールドに多言語ドキュメントを保存できる多言語アナライザーです。

- `externalField(String externalField)`

    この Milvus フィールドを、スキーマの `externalSource` で指定された外部ソース内の列にマップします。外部コレクションで使用します。

**戻り値の型：**

*FieldSchema*

**戻り値：**

**FieldSchema** オブジェクトです。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```java
// define a id field with autoID set to false
CreateCollectionReq.FieldSchema fieldSchema = CreateCollectionReq.FieldSchema.builder()
        .name("id")
        .dataType(DataType.Int64)
        .isPrimaryKey(Boolean.TRUE)
        .autoID(Boolean.FALSE)
        .build();
```
