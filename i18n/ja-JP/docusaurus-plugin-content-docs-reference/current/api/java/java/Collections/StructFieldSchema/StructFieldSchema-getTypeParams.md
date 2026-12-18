---
title: "getTypeParams() | Java"
slug: /java/java/StructFieldSchema-getTypeParams
sidebar_label: "getTypeParams()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、Array of Structs フィールドの型パラメーターを返します。 | Java"
type: origin
token: shared-StructFieldSchema-getTypeParams
displayed_sidebar: javaSidebar

---

# getTypeParams()

この操作は、Array of Structs フィールドの型パラメーターを返します。

```java
public Map<String, String> getTypeParams()
```

## リクエスト構文\{#request-syntax}

```java
getTypeParams()
```

**戻り値の型：**

*Map&lt;String, String&gt;*

**戻り値：**

戻り値は、指定した Array of Struct フィールドの型パラメーターのマップです。

## 例\{#example}

```java
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Collections;

// Build a StructFieldSchema instance that represents an Array of Struct field
CreateCollectionReq.StructFieldSchema structFieldSchema = CreateCollectionReq.StructFieldSchema.builder()
    .name("struct_field")
    .description("clips of a film")
    .typeParam("max_capacity", "100")
    .fields(Collections.singletonList(CreateCollectionReq.FieldSchema.builder()
        .name("frame_field")
        .dataType(DataType.Int32)
        .build()))
    .build();

structFieldSchema.getTypeParams();
```
