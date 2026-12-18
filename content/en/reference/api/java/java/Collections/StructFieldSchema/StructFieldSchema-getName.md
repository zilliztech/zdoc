---
title: "getName() | Java"
slug: /java/java/StructFieldSchema-getName
sidebar_label: "getName()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This operation returns the name of an Array of Structs field. | Java"
type: origin
token: shared-StructFieldSchema-getName
displayed_sidebar: javaSidebar

---

# getName()

This operation returns the name of an Array of Structs field.

```java
public String getName()
```

## Request Syntax\{#request-syntax}

```java
getName()
```

**RETURN TYPE:**

*String*

**RETURNS:**

The return value will be the name of the specified Array of Struct field.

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

structFieldSchema.getName();

// "struct_field"
```
