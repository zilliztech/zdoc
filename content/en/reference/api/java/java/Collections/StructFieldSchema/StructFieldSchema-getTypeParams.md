---
title: "getTypeParams() | Java"
slug: /java/java/StructFieldSchema-getTypeParams
sidebar_label: "getTypeParams()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This operation returns the type parameters of an Array of Structs field. | Java"
type: origin
token: shared-StructFieldSchema-getTypeParams
displayed_sidebar: javaSidebar

---

# getTypeParams()

This operation returns the type parameters of an Array of Structs field.

```java
public Map<String, String> getTypeParams()
```

## Request Syntax\{#request-syntax}

```java
getTypeParams()
```

**RETURN TYPE:**

*Map&lt;String, String&gt;*

**RETURNS:**

The return value will be a map of the type parameters of the specified Array of Struct field.

## Example\{#example}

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
