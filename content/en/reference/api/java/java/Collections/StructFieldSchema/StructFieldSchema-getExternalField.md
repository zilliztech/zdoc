---
title: "getExternalField() | Java"
slug: /java/java/StructFieldSchema-getExternalField
sidebar_label: "getExternalField()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This operation returns the external field name that this struct-array field maps to. | Java"
type: origin
token: shared-StructFieldSchema-getExternalField
displayed_sidebar: javaSidebar

---

# getExternalField()

This operation returns the external field name that this struct-array field maps to.

```java
public String getExternalField()
```

## Request Syntax\{#request-syntax}

```java
getExternalField()
```

**RETURN TYPE:**

*String*

**RETURNS:**

The external source field name that this struct-array field maps to, or an empty string when no external mapping is set.

## Example\{#example}

```java
import io.milvus.v2.service.collection.request.CreateCollectionReq;

// Build a StructFieldSchema instance that represents an Array of Struct field
CreateCollectionReq.StructFieldSchema structFieldSchema = CreateCollectionReq.StructFieldSchema.builder()
    .name("struct_field")
    .externalField("source_struct_column")
    .build();

String externalField = structFieldSchema.getExternalField();
```
