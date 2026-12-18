---
title: "StructFieldSchema | Java"
slug: /java/java/StructFieldSchema-StructFieldSchema
sidebar_label: "StructFieldSchema"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "StructFieldSchema 实例表示结构体数组字段中结构体元素的 Schema。Schema 概述了其结构体元素的结构。 | Java"
type: docx
token: E48jdYsExowaeux0GV5cfKZTnPp
sidebar_position: 34
keywords: 
  - 稀疏与稠密
  - 稠密向量
  - 分层可导航小世界
  - 稠密嵌入
  - zilliz
  - zilliz cloud
  - 云
  - StructFieldSchema
  - javaV230
displayed_sidebar: javaSidebar

---

import Admonition from '@theme/Admonition';

# StructFieldSchema

**StructFieldSchema** 实例表示结构体数组字段中结构体元素的 Schema。Schema 概述了其结构体元素的结构。

```java
io.milvus.v2.service.collection.request.CreateCollectionReq.StructFieldSchema
```

<Admonition type="info" icon="📘" title="Notes">

此类无法显式实例化。您需要描述一个包含结构体数组字段的 Collection，才能查看其实例。

</Admonition>

## 构造函数\{#constructor}

通过定义名称、字段和其他参数来构造结构体字段的 Schema。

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

**构建器方法：**

- `name(String name)`

    结构体字段的名称。

- `description(String description)`

    结构体字段的描述。

- `fields(List<CreateCollectionReq.FieldSchema> fields)`

    每个结构体元素包含的标量字段或向量字段。请参见 [FieldSchema](./Collections-FieldSchema)。

- `maxCapacity(Integer maxCapacity)`

    每行允许的结构体元素最大数量。

- `nullable(Boolean nullable)`

    结构体字段是否可为 null。

- `typeParams(Map<String, String> typeParams)`

    为结构体字段传递给服务器的附加类型参数。

- `typeParam(String key, String value)`

    向结构体字段添加单个类型参数。

- `externalField(String externalField)`

    当 Collection 由外部源提供支持时，映射到该结构体数组字段的外部源字段。仅当 Collection 声明了外部源时适用。

## 示例\{#example}

以下示例演示了如何创建结构体数组字段，并向其结构体元素添加字段。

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

## 方法\{#methods}

以下是 `StructFieldSchema` 类的方法：
