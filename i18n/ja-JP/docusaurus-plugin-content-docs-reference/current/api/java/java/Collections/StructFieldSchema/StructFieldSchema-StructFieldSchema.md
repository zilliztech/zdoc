---
title: "StructFieldSchema | Java"
slug: /java/java/StructFieldSchema-StructFieldSchema
sidebar_label: "StructFieldSchema"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "StructFieldSchema インスタンスは、Array of Structs フィールド内の Struct 要素のスキーマを表します。スキーマは、Struct 要素の構造の概要を示します。 | Java"
type: docx
token: E48jdYsExowaeux0GV5cfKZTnPp
sidebar_position: 34
keywords: 
  - Sparse と Dense
  - 密ベクトル
  - Hierarchical Navigable Small Worlds
  - 密な埋め込み
  - zilliz
  - zilliz cloud
  - クラウド
  - StructFieldSchema
  - javaV230
displayed_sidebar: javaSidebar

---

import Admonition from '@theme/Admonition';

# StructFieldSchema

**StructFieldSchema** インスタンスは、Array of Structs フィールド内の Struct 要素のスキーマを表します。スキーマは、Struct 要素の構造の概要を示します。

```java
io.milvus.v2.service.collection.request.CreateCollectionReq.StructFieldSchema
```

<Admonition type="info" icon="📘" title="Notes">

このクラスは明示的にインスタンス化できません。インスタンスを確認するには、Array of Structs フィールドを含むコレクションを定義する必要があります。

</Admonition>

## コンストラクター\{#constructor}

名前、フィールド、その他のパラメーターを定義して、構造体フィールドのスキーマを構築します。

```java
CreateCollectionReq.StructFieldSchema.builder()
    .name(String name)
    .description(String description)
    .fields(List<CreateCollectionReq.FieldSchema> fields)
    .maxCapacity(Integer maxCapacity)
    .nullable(Boolean nullable)
    .typeParams(Map<String, String> typeParams)
    .externalField(String externalField)
    .build();
```

**ビルダーメソッド：**

- `name(String name)`

    構造体フィールドの名前です。

- `description(String description)`

    構造体フィールドの説明です。

- `fields(List<CreateCollectionReq.FieldSchema> fields)`

    各構造体要素に含まれるスカラーフィールドまたはベクトルフィールドです。詳細については、[FieldSchema](./Collections-FieldSchema) を参照してください。

- `maxCapacity(Integer maxCapacity)`

    各行で許可される構造体要素の最大数です。

- `nullable(Boolean nullable)`

    構造体フィールドに null を指定できるかどうかです。

- `typeParams(Map<String, String> typeParams)`

    構造体フィールド用にサーバーへ渡される追加の型パラメーターです。

- `typeParam(String key, String value)`

    構造体フィールドに単一の型パラメーターを追加します。

- `externalField(String externalField)`

    コレクションが外部ソースを基盤とする場合に、この構造体配列フィールドにマップされる外部ソースフィールドです。この設定は、コレクションが外部ソースを宣言している場合にのみ適用されます。

## 例\{#example}

次の例では、Array of Structs フィールドを作成し、その Struct 要素にフィールドを追加する方法を示します。

```java
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;

// Define a Collection Schema that contains an Array of Struct field
String STRUCT_FIELD = "struct_field";
String FRAME_FIELD = "frame_field";
String CLIP_VECTOR_FIELD = "clip_vector_field";
String DESC_FIELD = "desc_field";
String DESC_VECTOR_FIELD = "desc_vector_field";
int VECTOR_DIM = 4;

CreateCollectionReq.CollectionSchema collectionSchema = CreateCollectionReq.CollectionSchema.builder()
        .build();

collectionSchema.addField(AddFieldReq.builder()
        .fieldName(STRUCT_FIELD)
        .description("clips of a film")
        .dataType(DataType.Array)
        .elementType(DataType.Struct)
        .maxCapacity(100)
        .addStructField(AddFieldReq.builder()
                .fieldName(FRAME_FIELD)
                .description("from which frame this clip begin")
                .dataType(DataType.Int32)
                .build())
        .addStructField(AddFieldReq.builder()
                .fieldName(CLIP_VECTOR_FIELD)
                .description("embedding of a clip")
                .dataType(DataType.FloatVector)
                .dimension(VECTOR_DIM)
                .build())
        .addStructField(AddFieldReq.builder()
                .fieldName(DESC_FIELD)
                .description("description of a clip")
                .dataType(DataType.VarChar)
                .maxLength(1024)
                .build())
        .addStructField(AddFieldReq.builder()
                .fieldName(DESC_VECTOR_FIELD)
                .description("embedding of description")
                .dataType(DataType.FloatVector)
                .dimension(VECTOR_DIM)
                .build())
        .build());
```

## メソッド\{#methods}

以下は、`StructFieldSchema` クラスのメソッドです。
