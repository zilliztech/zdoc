---
title: "getDescription() | Java"
slug: /java/java/StructFieldSchema-getDescription
sidebar_label: "getDescription()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作返回 Array of Structs 字段的描述。 | Java"
type: origin
token: shared-StructFieldSchema-getDescription
displayed_sidebar: javaSidebar

---

# getDescription()

此操作返回 Array of Structs 字段的描述。

```java
public String getDescription()
```

## 请求语法\{#request-syntax}

```java
getDescription()
```

**返回类型：**

*String*

**返回：**

返回值为指定的 Array of Struct 字段的描述。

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

structFieldSchema.getDescription();

// "clips of a film"
```
