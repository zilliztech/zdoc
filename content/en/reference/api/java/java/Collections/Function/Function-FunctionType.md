---
title: "FunctionType | Java"
slug: /java/java/Function-FunctionType
sidebar_label: "FunctionType"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "A FunctionType instance represents one of the supported server-side function types and provides conversion by name or numeric code. | Java"
type: docx
token: HShjdZsU3oknh2x1ezkcRqGqn6b
sidebar_position: 2
keywords: 
  - Video deduplication
  - Video similarity search
  - Vector retrieval
  - Audio similarity search
  - zilliz
  - zilliz cloud
  - cloud
  - FunctionType
  - javaV230
displayed_sidebar: javaSidebar

---

# FunctionType

Represents the supported server-side function types and provides conversion by name or numeric code.

```java
public enum FunctionType
```

**Constants:**

- **UNKNOWN (0)**

    Represents an unknown or unsupported function type. `fromName()` and `fromCode()` return this value when no match is found.

- **BM25 (1)**

    Represents the BM25 full-text scoring function.

- **TEXTEMBEDDING (2)**

    Represents a text-embedding function.

- **RERANK (3)**

    Represents a reranking function.

- **MINHASH (4)**

    Represents a MinHash function.

- **MOLFINGERPRINT (5)**

    Represents a molecular-fingerprint function.

**RETURNS:**

*FunctionType*

An enum value describing the server-side function type.

## Example\{#example}

```java
import io.milvus.common.clientenum.FunctionType;

FunctionType byName = FunctionType.fromName("BM25");
FunctionType byCode = FunctionType.fromCode(1);

int code = byName.getCode();
String name = byCode.getName();
```
