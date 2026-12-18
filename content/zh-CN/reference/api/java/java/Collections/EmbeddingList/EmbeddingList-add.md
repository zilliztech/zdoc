---
title: "add() | Java"
slug: /java/java/EmbeddingList-add
sidebar_label: "add()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会向 EmbeddingList 实例添加向量嵌入。 | Java"
type: docx
token: CJcWdpdqLoZiEExhfagc9A0jnag
sidebar_position: 36
keywords: 
  - 什么是非结构化数据
  - 向量嵌入
  - 向量存储
  - 开源向量 Database
  - zilliz
  - zilliz cloud
  - 云
  - add()
  - javaV230
displayed_sidebar: javaSidebar

---

# add()

此操作会向 **[EmbeddingList](./EmbeddingList-EmbeddingList)** 实例添加向量嵌入。

```java
public void add(BaseVector vector)
```

**参数：**

- **vector** （*[BaseVector](./BaseVector-BaseVector)*）

    要添加到当前 [EmbeddingList](./EmbeddingList-EmbeddingList) 的向量嵌入。此参数接受任何 **BaseVector** 实现，例如 `FloatVec`、`Int8Vec` 和 `BinaryVec`。请参见 [BaseVector](./BaseVector-BaseVector)。

**返回类型：**

*EmbeddingList*

**返回：**

可再次用于链式调用其他 `add()` 方法的 **EmbeddingList** 实例。请参见 [EmbeddingList](./EmbeddingList-EmbeddingList)。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    如果提供了不同类型的向量嵌入，则会引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.vector.request.data.EmbeddingList;
import io.milvus.v2.service.vector.request.data.FloatVec;

// 1. Initialize an EmbeddingList
EmbeddingList embeddingList = new EmbeddingList();

// 2. Add vector embedding
embeddingList.add(new FloatVec(new float[]{0.1f, 0.2f, 0.3f, 0.4f, 0.5f}));
```
