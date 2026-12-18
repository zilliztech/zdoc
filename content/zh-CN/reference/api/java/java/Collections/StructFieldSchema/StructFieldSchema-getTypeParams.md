---
title: "getTypeParams() | Java"
slug: /java/java/StructFieldSchema-getTypeParams
sidebar_label: "getTypeParams()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作返回 Array of Structs 字段的类型参数。 | Java"
type: origin
token: shared-StructFieldSchema-getTypeParams
displayed_sidebar: javaSidebar

---

# getTypeParams()

此操作返回 Array of Structs 字段的类型参数。

```java
public Map<String, String> getTypeParams()
```

## 请求语法\{#request-syntax}

```java
getTypeParams()
```

**返回类型：**

*Map&lt;String, String&gt;*

**返回：**

返回值将是所指定 Array of Struct 字段的类型参数映射。

## 示例\{#example}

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
