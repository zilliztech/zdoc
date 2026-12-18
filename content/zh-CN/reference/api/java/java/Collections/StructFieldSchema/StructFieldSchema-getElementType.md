---
title: "getElementType() | Java"
slug: /java/java/StructFieldSchema-getElementType
sidebar_label: "getElementType()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作返回 Array of Structs 字段中 Struct 元素的数据类型。 | Java"
type: origin
token: shared-StructFieldSchema-getElementType
displayed_sidebar: javaSidebar

---

# getElementType()

此操作返回 Array of Structs 字段中 Struct 元素的数据类型。

```java
public DataType getElementType()
```

## 请求语法\{#request-syntax}

```java
getElementType()
```

**返回类型：**

*[DataType](./Collections-DataType)*

**返回：**

返回值始终为 `DataType.Array`。

## 示例\{#example}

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
