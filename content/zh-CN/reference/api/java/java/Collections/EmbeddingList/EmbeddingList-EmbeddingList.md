---
title: "EmbeddingList | Java"
slug: /java/java/EmbeddingList-EmbeddingList
sidebar_label: "EmbeddingList"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "EmbeddingList 实例表示一个向量嵌入列表。您可以使用 EmbeddingList 实例，在针对 Array of Structs 字段中的向量字段执行搜索时构建查询向量。 | Java"
type: docx
token: NQgpd7JHBoAgzzxU5PXcYml5nSd
sidebar_position: 32
keywords: 
  - Pinecone 对比 Milvus
  - Chroma 对比 Milvus
  - Annoy 向量搜索
  - Milvus
  - Zilliz
  - Zilliz Cloud
  - 云
  - EmbeddingList
  - javaV230
displayed_sidebar: javaSidebar

---

# EmbeddingList

**EmbeddingList** 实例表示向量嵌入列表。您可以使用 **EmbeddingList** 实例，在针对 Array of Structs 字段中的向量字段执行搜索时构建查询向量。它实现了 [BaseVector](./BaseVector-BaseVector)。

```java
io.milvus.v2.service.vector.request.data.EmbeddingList
```

## 构造函数\{#constructor}

构造一个空嵌入列表或由给定向量嵌入组成的列表。

```java
EmbeddingList()
```

**返回类型：**

EmbeddingList

**返回：**

EmbeddingList 实例包含一个或多个向量嵌入。您可以使用该实例搜索 Array of Structs 字段中 Struct 元素内的向量字段。

## 示例\{#example}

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
