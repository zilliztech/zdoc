---
title: "CollectionSchema | Java"
slug: /java/java/CollectionSchema-CollectionSchema
sidebar_label: "CollectionSchema"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "CollectionSchema インスタンスは、コレクションのスキーマを表します。スキーマは、コレクションの構造の概要を示します。 | Java"
type: docx
token: IXVHdXVncoEp64xD6vdcvUJwnlH
sidebar_position: 2
keywords: 
  - 画像類似検索
  - コンテキストウィンドウ
  - 自然言語検索
  - 類似検索
  - zilliz
  - zilliz cloud
  - クラウド
  - CollectionSchema
  - javaV230
displayed_sidebar: javaSidebar

---

# CollectionSchema

**CollectionSchema** インスタンスは、コレクションのスキーマを表します。スキーマは、コレクションの構造の概要を示します。

```java
io.milvus.v2.service.collection.request.CreateCollectionReq.CollectionSchema
```

## コンストラクター\{#constructor}

フィールド、データ型、その他のパラメーターを定義して、コレクションのスキーマを構築します。

```java
CreateCollectionReq.CollectionSchema.builder()
    .fieldSchemaList(List<CreateCollectionReq.FieldSchema> fieldSchemaList)
    .structFields(List<CreateCollectionReq.StructFieldSchema> structFields)
    .enableDynamicField(boolean enableDynamicField)
    .functionList(List<CreateCollectionReq.Function> functionList)
    .externalSource(String externalSource)
    .externalSpec(JsonObject externalSpec)
    .build();
```

**ビルダーメソッド：**

- `fieldSchemaList(List<CreateCollectionReq.FieldSchema> fieldSchemaList)`

    コレクションスキーマ内のフィールドを定義する **[FieldSchema](./Collections-FieldSchema)** オブジェクトのリストです。フィールドスキーマは 1つのフィールドを表し、そのメタデータを保持します。一方、**CollectionSchema** は [FieldSchema](./Collections-FieldSchema) オブジェクトのリストをまとめて、完全なスキーマを定義します。

- `structFields(List<CreateCollectionReq.StructFieldSchema> structFields)`

    スキーマの構造体フィールド（ネストされたオブジェクトフィールド）のリストです。コレクションに、値自体が構造化レコードであるフィールドが含まれる場合に使用します。詳細については、[StructFieldSchema](./StructFieldSchema-StructFieldSchema) を参照してください。

- `enableDynamicField(boolean enableDynamicField)`

    `true` に設定すると、非表示の動的フィールド（`$meta`）が有効になり、挿入時に宣言されたスキーマ外の任意のキーと値からなる属性を含めることができます。デフォルト：`false`。

- `functionList(List<CreateCollectionReq.Function> functionList)`

    挿入時に既存のフィールドから値を導出する関数（例：BM25、JSON パス抽出）をアタッチします。各 `Function` は、入力、出力、およびパラメーターを宣言します。詳細については、[Function](./Function-Function) を参照してください。

- `externalSource(String externalSource)`

    このコレクションにバインドされた外部ソース（例：S3 バケット、レイクハウステーブル）を指定します。`externalSpec` と組み合わせて、Milvus の外部から更新される外部コレクションを定義します。

- `externalSpec(JsonObject externalSpec)`

    外部ソースの仕様です。通常は、接続の詳細と更新ポリシーを記述する JSON です。`externalSource` と組み合わせて使用します。

    仕様には、`format` などの副次的なパラメーターが含まれます。`format` に指定できる値は `parquet`、`vortex`、`lance-table`、`iceberg-table`、`milvus-table` です。`milvus-table` の場合は、`externalSource` に Milvus スナップショットのメタデータ JSON パスを設定します（例：`s3://bucket/snapshots/{collection_id}/metadata/{snapshot_id}.json`）。

**戻り値の型：**

*CollectionSchema*

**戻り値：**

**CollectionSchema** オブジェクトです。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.client.MilvusClientV2;

// 2. Define a Collection Schema
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
int dim = 2;
// add two fields, id and vector
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).description("id").build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(dim).build());
```

## メソッド\{#methods}

以下は、`CollectionSchema` クラスのメソッドです。
