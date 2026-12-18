---
title: "setTypeParams() | Java"
slug: /java/java/StructFieldSchema-setTypeParams
sidebar_label: "setTypeParams()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This operation sets the type parameters of an Array of Structs field. | Java"
type: origin
token: shared-StructFieldSchema-setTypeParams
displayed_sidebar: javaSidebar

---

# setTypeParams()

This operation sets the type parameters of an Array of Structs field.

```java
public void setTypeParams(Map<String, String> typeParams)
```

## Request Syntax\{#request-syntax}

```java
setTypeParams(Map<String, String> typeParams)
```

**PARAMETERS:**

- **typeParams** (*Map&lt;String, String&gt;*)

    A map of struct-field type parameters. Supported keys include `mmap.enabled` and `warmup`.

**RETURNS:**

*void*

## Example\{#example}

```java
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Map;

CreateCollectionReq.StructFieldSchema structFieldSchema = CreateCollectionReq.StructFieldSchema.builder()
    .name("metadata")
    .maxCapacity(100)
    .fields(Collections.emptyList())
    .build();

structFieldSchema.setTypeParams(Map.of(
    "mmap.enabled", "true",
    "warmup", "sync"
));
```
