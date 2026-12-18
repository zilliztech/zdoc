---
title: "getFields() | Java"
slug: /java/java/StructFieldSchema-getFields
sidebar_label: "getFields()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、Array of Structs 内の Struct 要素のフィールドを返します。 | Java"
type: origin
token: shared-StructFieldSchema-getFields
displayed_sidebar: javaSidebar

---

# getFields()

この操作は、Array of Structs 内の Struct 要素のフィールドを返します。

```java
public List<CreateCollectionReq.FieldSchema> getFields()
```

## リクエスト構文\{#request-syntax}

```java
getFields()
```

**戻り値の型：**

*List&lt;CreateCollectionReq.FieldSchema&gt;*

**戻り値：**

戻り値は、Array of Structs 内の Struct 要素のフィールドです。各フィールドは、[FieldSchema](./Collections-FieldSchema) オブジェクトです。

## 例\{#example}

```java
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Collections;

// Build a StructFieldSchema instance that represents an Array of Struct field
CreateCollectionReq.StructFieldSchema structFieldSchema = CreateCollectionReq.StructFieldSchema.builder()
    .name("struct_field")
    .description("clips of a film")
    .maxCapacity(100)
    .fields(Collections.singletonList(CreateCollectionReq.FieldSchema.builder()
        .name("frame_field")
        .dataType(DataType.Int32)
        .build()))
    .build();

structFieldSchema.getFields();
```
