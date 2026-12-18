---
title: "addField() | Java"
slug: /java/java/CollectionSchema-addField
sidebar_label: "addField()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、コレクションのスキーマにフィールドを追加します。 | Java"
type: docx
token: XB9idvIRPo2fEix50dvcAsQHnCg
sidebar_position: 1
keywords: 
  - 画像検索
  - LLMs
  - 機械学習
  - RAG
  - zilliz
  - zilliz cloud
  - クラウド
  - addField()
  - javaV230
displayed_sidebar: javaSidebar

---

# addField()

この操作は、コレクションのスキーマにフィールドを追加します。

```java
public CollectionSchema addField(AddFieldReq addFieldReq)
```

## リクエスト構文\{#request-syntax}

```java
CollectionSchema.addField(AddFieldReq.builder()
    .fieldName(String fieldName)
    .description(String description)
    .dataType(DataType dataType)
    .maxLength(Integer maxLength)
    .isPrimaryKey(Boolean isPrimaryKey)
    .isPartitionKey(Boolean isPartitionKey)
    .isClusteringKey(Boolean isClusteringKey)
    .autoID(Boolean autoID)
    .dimension(int dimension)
    .elementType(DataType elementType)
    .maxCapacity(Integer maxCapacity)
    .isNullable(Boolean isNullable)
    .elementNullable(Boolean elementNullable)
    .defaultValue(Object defaultValue)
    .enableDefaultValue(boolean enableDefaultValue)
    .enableAnalyzer(Boolean enableAnalyzer)
    .enableMatch(Boolean enableMatch)
    .analyzerParams(Map<String, Object> analyzerParams)
    .typeParams(Map<String, String> typeParams)
    .multiAnalyzerParams(Map<String, Object> multiAnalyzerParams)
    .structFields(List<CreateCollectionReq.FieldSchema> structFields)
    .addStructField(AddFieldReq addFieldReq)
    .externalField(String externalField)
    .build()
)
```

**ビルダーメソッド：**

- `fieldName(String fieldName)`

    フィールドの名前です。

- `description(String description)`

    フィールドの説明です。

- `dataType(DataType dataType)`

    フィールドのデータ型です。

    さまざまなフィールドにデータ型を選択する際は、次のオプションから選択できます。[DataType](./Collections-DataType) を参照してください。

- `maxLength(Integer maxLength)`

    値に含めることができる最大文字数です。

    このフィールドの **[dataType](./Collections-DataType)** が **DataType.VarChar** に設定されている場合、必須です。

- `isPrimaryKey(Boolean isPrimaryKey)`

    現在のフィールドがプライマリフィールドであるかどうかです。

    **True** に設定すると、現在のフィールドがプライマリフィールドになります。

- `isPartitionKey(Boolean isPartitionKey)`

    現在のフィールドが partitionKey フィールドであるかどうかです。

    **True** に設定すると、現在のフィールドがパーティションキーになります。

- `isClusteringKey(Boolean isClusteringKey)`

    現在のフィールドがクラスタリングキーであるかどうかです。クラスタリングキーは、ディスク上のセグメントのグループ化を制御し、このフィールドでフィルタリングするクエリを高速化します。

- `autoID(Boolean autoID)`

    プライマリフィールドを自動インクリメントするかどうかです。

    **True** に設定すると、プライマリフィールドが自動インクリメントされます。この場合、エラーを防ぐため、挿入するデータにプライマリフィールドを含めないでください。

    このパラメーターは、**isPrimaryKey** が **True** に設定されているフィールドに設定してください。

- `dimension(int dimension)`

    ベクトルフィールドの次元数です。値は 1 より大きい必要があり、通常は使用している埋め込みモデルによって決まります。

    このフィールドの **[dataType](./Collections-DataType)** が **DataType.FloatVector** に設定されている場合、必須です。

- `elementType(DataType elementType)`

    配列フィールド内の要素のデータ型です。

    このフィールドの **[dataType](./Collections-DataType)** が **DataType.Array** に設定されている場合、必須です。

- `maxCapacity(Integer maxCapacity)`

    配列フィールドに含めることができる要素の最大数です。

    このフィールドの **[dataType](./Collections-DataType)** が **DataType.Array** に設定されている場合、必須です。

- `isNullable(Boolean isNullable)`

    フィールドで null 値を受け入れられるかどうかを指定する Boolean パラメーターです。

    詳細については、Nullable & Default を参照してください。

- `elementNullable(Boolean elementNullable)`

    Array または ArrayOfVector 構造体のサブフィールドの内部要素を null にできるかどうかです。デフォルトは `false` です。

- `defaultValue(Object defaultValue)`

    コレクションスキーマの作成時に、特定のフィールドのデフォルト値を設定します。これは、データの挿入時に値が明示的に指定されていない場合でも、特定のフィールドに初期値を持たせたいときに特に役立ちます。[DataType](./Collections-DataType) を参照してください。

- `enableDefaultValue(boolean enableDefaultValue)`

    設定済みの `defaultValue` をサーバーに渡すかどうかです。`true` に設定するとデフォルト値が有効になります。それ以外の場合、デフォルト値は無視されます。

- `enableAnalyzer(Boolean enableAnalyzer)`

    指定した `VARCHAR` フィールドのテキスト分析を有効にするかどうかです。`true` に設定すると、Milvus にテキストアナライザーを使用するように指示します。テキストアナライザーは、フィールドのテキストコンテンツをトークン化してフィルタリングします。

- `enableMatch(Boolean enableMatch)`

    指定した `VARCHAR` フィールドのキーワードマッチングを有効にするかどうかです。`true` に設定すると、Milvus はこのフィールドに転置インデックスを作成し、キーワードの検索を迅速かつ効率的に行えるようにします。`enableMatch` は `enableAnalyzer` と連携して、構造化された用語ベースのテキスト検索を提供します。

- `analyzerParams(Map<String, Object> analyzerParams)`

    テキスト処理用のアナライザーを構成します。特に `DataType.VarChar` フィールドに使用します。このパラメーターは、キーワードマッチングまたは全文検索に使用されるテキストフィールド向けに、トークナイザーとフィルターの設定を構成します。

- `typeParams(Map<String, String> typeParams)`

    追加する現在のフィールドのデータ型に固有のパラメーターです。たとえば、`VarChar` フィールドに `maxLength` を設定できます。指定すると、上記で指定した対応するパラメーター値が上書きされます。

- `multiAnalyzerParams(Map<String, Object> multiAnalyzerParams)`

    多言語アナライザーです。テキストフィールドに複数のアナライザーを構成し、このテキストフィールドに多言語ドキュメントを保存できます。

- `structFields(List<CreateCollectionReq.FieldSchema> structFields)`

    Array of Structs フィールド内のフィールドのリストです。

    このフィールドの **[dataType](./Collections-DataType)** が **DataType.Array** に設定され、このフィールドの **elementType** が **DataType.Struct** に設定されている場合、必須です。[FieldSchema](./Collections-FieldSchema) を参照してください。

- `addStructField(AddFieldReq addFieldReq)`

    指定されたフィールドリクエストを [FieldSchema](./Collections-FieldSchema) に変換し、構造体サブフィールドのリストに追加します。

- `externalField(String externalField)`

    この Milvus フィールドがマップ先とする外部フィールドの名前です。`CollectionSchema` の `externalSource` および `externalSpec` と組み合わせて使用し、外部データソースを基盤とするコレクションを宣言します。リフレッシュ時に、外部フィールドの値がこの Milvus フィールドに取り込まれます。

**戻り値：**

*CollectionSchema*

更新された `CollectionSchema` オブジェクトです。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;

// Define a Collection Schema and add two fields, id and vector
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
int dim = 2;
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).description("id").build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(dim).build());
```
