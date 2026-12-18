---
title: "getMaxCapacity() | Java"
slug: /java/java/StructFieldSchema-getMaxCapacity
sidebar_label: "getMaxCapacity()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、Array of Structs フィールドの最大容量を返します。 | Java"
type: origin
token: shared-StructFieldSchema-getMaxCapacity
displayed_sidebar: javaSidebar

---

# getMaxCapacity()

この操作は、Array of Structs フィールドの最大容量を返します。

```java
public Integer getMaxCapacity()
```

## リクエスト構文\{#request-syntax}

```java
getMaxCapacity()
```

**戻り値の型：**

*Integer*

**戻り値：**

戻り値は、指定した Array of Struct フィールドの最大容量です。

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

structFieldSchema.getMaxCapacity();

// 100
```
