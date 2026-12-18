---
title: "getFields() | Java"
slug: /java/java/StructFieldSchema-getFields
sidebar_label: "getFields()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作返回结构体数组中 Struct 元素的字段。 | Java"
type: origin
token: shared-StructFieldSchema-getFields
displayed_sidebar: javaSidebar

---

# getFields()

此操作返回结构体数组中 Struct 元素的字段。

```java
public List<CreateCollectionReq.FieldSchema> getFields()
```

## 请求语法\{#request-syntax}

```java
getFields()
```

**返回类型：**

*List&lt;CreateCollectionReq.FieldSchema&gt;*

**返回：**

返回值将是结构体数组中 Struct 元素的字段。每个字段都是一个 [FieldSchema](./Collections-FieldSchema) 对象。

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

structFieldSchema.getFields();
```
