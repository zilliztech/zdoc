---
title: "getName() | Java"
slug: /java/java/StructFieldSchema-getName
sidebar_label: "getName()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、Array of Structs フィールドの名前を返します。 | Java"
type: origin
token: shared-StructFieldSchema-getName
displayed_sidebar: javaSidebar

---

# getName()

この操作は、Array of Structs フィールドの名前を返します。

```java
public String getName()
```

## リクエスト構文\{#request-syntax}

```java
getName()
```

**戻り値の型：**

*String*

**戻り値：**

戻り値は、指定した Array of Struct フィールドの名前です。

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

structFieldSchema.getName();

// "struct_field"
```
