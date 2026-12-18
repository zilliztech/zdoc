---
title: "EmbeddingList | Java"
slug: /java/java/EmbeddingList-EmbeddingList
sidebar_label: "EmbeddingList"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "EmbeddingList インスタンスは、ベクトル埋め込みのリストを表します。EmbeddingList インスタンスを使用すると、Array of Structs フィールド内のベクトルフィールドに対する検索でクエリベクトルを構築できます。 | Java"
type: docx
token: NQgpd7JHBoAgzzxU5PXcYml5nSd
sidebar_position: 32
keywords: 
  - Pinecone vs Milvus
  - Chroma vs Milvus
  - Annoy ベクトル検索
  - milvus
  - zilliz
  - zilliz cloud
  - クラウド
  - EmbeddingList
  - javaV230
displayed_sidebar: javaSidebar

---

# EmbeddingList

**EmbeddingList** インスタンスは、ベクトル埋め込みのリストを表します。**EmbeddingList** インスタンスを使用すると、Array of Structs フィールド内のベクトルフィールドに対する検索でクエリベクトルを構築できます。これは [BaseVector](./BaseVector-BaseVector) を実装します。

```java
io.milvus.v2.service.vector.request.data.EmbeddingList
```

## コンストラクター\{#constructor}

空の埋め込みリスト、または指定されたベクトル埋め込みのリストを構築します。

```java
EmbeddingList()
```

**戻り値の型：**

EmbeddingList

**戻り値：**

EmbeddingList インスタンスは、1つまたは複数のベクトル埋め込みで構成されます。これを使用して、Array of Structs フィールドの Struct 要素内のベクトルフィールドを検索できます。

## 例\{#example}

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
