---
title: "getDescription() | Java"
slug: /java/java/StructFieldSchema-getDescription
sidebar_label: "getDescription()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、Array of Structs フィールドの説明を返します。 | Java"
type: origin
token: shared-StructFieldSchema-getDescription
displayed_sidebar: javaSidebar

---

# getDescription()

この操作は、Array of Structs フィールドの説明を返します。

```java
public String getDescription()
```

## リクエスト構文\{#request-syntax}

```java
getDescription()
```

**戻り値の型：**

*String*

**戻り値：**

戻り値は、指定した Array of Struct フィールドの説明です。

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

structFieldSchema.getDescription();

// "clips of a film"
```
