---
title: "getMaxCapacity() | Java"
slug: /java/java/StructFieldSchema-getMaxCapacity
sidebar_label: "getMaxCapacity()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作返回 Struct 数组字段的最大容量。 | Java"
type: origin
token: shared-StructFieldSchema-getMaxCapacity
displayed_sidebar: javaSidebar

---

# getMaxCapacity()

此操作返回 Struct 数组字段的最大容量。

```java
public Integer getMaxCapacity()
```

## 请求语法\{#request-syntax}

```java
getMaxCapacity()
```

**返回类型：**

*Integer*

**返回：**

返回值为指定 Struct 数组字段的最大容量。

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

structFieldSchema.getMaxCapacity();

// 100
```
