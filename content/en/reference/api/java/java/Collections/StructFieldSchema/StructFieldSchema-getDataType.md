---
title: "getDataType() | Java"
slug: /java/java/StructFieldSchema-getDataType
sidebar_label: "getDataType()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This operation returns the data type of an Array of Structs field. | Java"
type: origin
token: shared-StructFieldSchema-getDataType
displayed_sidebar: javaSidebar

---

# getDataType()

This operation returns the data type of an Array of Structs field.

```java
public DataType getDataType()
```

## Request Syntax\{#request-syntax}

```java
getDataType()
```

**RETURN TYPE:**

*[DataType](./Collections-DataType)*

**RETURNS:**

The return value will always be `DataType.Array`.

## Example\{#example}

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
