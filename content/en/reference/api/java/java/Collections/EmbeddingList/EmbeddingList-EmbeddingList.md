---
title: "EmbeddingList | Java"
slug: /java/java/EmbeddingList-EmbeddingList
sidebar_label: "EmbeddingList"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "An EmbeddingList instance represents a list of vector embeddings. You can use an EmbeddingList instance to build the query vectors in a search against a vector field in an Array of Structs field. | Java"
type: docx
token: NQgpd7JHBoAgzzxU5PXcYml5nSd
sidebar_position: 32
keywords: 
  - Pinecone vs Milvus
  - Chroma vs Milvus
  - Annoy vector search
  - milvus
  - zilliz
  - zilliz cloud
  - cloud
  - EmbeddingList
  - javaV230
displayed_sidebar: javaSidebar

---

# EmbeddingList

An **EmbeddingList** instance represents a list of vector embeddings. You can use an **EmbeddingList** instance to build the query vectors in a search against a vector field in an Array of Structs field. It implements [BaseVector](./BaseVector-BaseVector).

```java
io.milvus.v2.service.vector.request.data.EmbeddingList
```

## Constructor\{#constructor}

Constructs an empty embedding list or a list of given vector embeddings.

```java
EmbeddingList()
```

**RETURN TYPE:**

EmbeddingList

**RETURNS:**

An EmbeddingList instance comprises one or multiple vector embeddings. You can use it to search against the vector fields in the Struct elements of an Array of Structs field.

## Example\{#example}

```java
import io.milvus.v2.service.vector.request.data.EmbeddingList;
import io.milvus.v2.service.vector.request.data.FloatVec;
import java.util.Arrays;
import java.util.List;

// 1. Build query vectors for an Array of Structs field
List<Float> vector1 = Arrays.asList(0.1f, 0.2f, 0.3f, 0.4f);
List<Float> vector2 = Arrays.asList(0.2f, 0.3f, 0.4f, 0.5f);
List<Float> vector3 = Arrays.asList(0.3f, 0.4f, 0.5f, 0.6f);
List<Float> vector4 = Arrays.asList(0.4f, 0.5f, 0.6f, 0.7f);

// 2. Initialize EmbeddingList
EmbeddingList embeddingList1 = new EmbeddingList();
embeddingList1.add(new FloatVec(vector1));
embeddingList1.add(new FloatVec(vector2));

EmbeddingList embeddingList2 = new EmbeddingList();
embeddingList2.add(new FloatVec(vector3));
embeddingList2.add(new FloatVec(vector4));
```
