---
title: "getElementType() | Java"
slug: /java/java/StructFieldSchema-getElementType
sidebar_label: "getElementType()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、Array of Structs フィールド内の Struct 要素のデータ型を返します。 | Java"
type: origin
token: shared-StructFieldSchema-getElementType
displayed_sidebar: javaSidebar

---

# getElementType()

この操作は、Array of Structs フィールド内の Struct 要素のデータ型を返します。

```java
public DataType getElementType()
```

## リクエスト構文\{#request-syntax}

```java
getElementType()
```

**戻り値の型：**

*[DataType](./Collections-DataType)*

**戻り値：**

戻り値は常に `DataType.Array` です。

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

structFieldSchema.getElementType();

// DataType.Struct
```
