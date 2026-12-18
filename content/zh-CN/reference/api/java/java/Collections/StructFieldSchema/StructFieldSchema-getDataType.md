---
title: "getDataType() | Java"
slug: /java/java/StructFieldSchema-getDataType
sidebar_label: "getDataType()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作返回结构体数组字段的数据类型。 | Java"
type: origin
token: shared-StructFieldSchema-getDataType
displayed_sidebar: javaSidebar

---

# getDataType()

此操作返回结构体数组字段的数据类型。

```java
public DataType getDataType()
```

## 请求语法\{#request-syntax}

```java
getDataType()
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

structFieldSchema.getDataType();

// DataType.Array
```
