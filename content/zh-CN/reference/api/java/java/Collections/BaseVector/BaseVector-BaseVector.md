---
title: "BaseVector | Java"
slug: /java/java/BaseVector-BaseVector
sidebar_label: "BaseVector"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "所有可用于搜索和插入请求的向量数据类型的基接口，例如 float、binary、sparse float、int8、float16 和 bfloat16 向量。 | Java"
type: origin
token: shared-BaseVector-BaseVector
displayed_sidebar: javaSidebar

---

# BaseVector

所有可用于搜索和插入请求的向量数据类型的基接口，例如 float、binary、sparse float、int8、float16 和 bfloat16 向量。

```java
io.milvus.v2.service.vector.request.data.BaseVector
```

**方法：**

- `getPlaceholderType()`（*PlaceholderType*）

    返回向量的占位符类型，它描述向量数据在请求中的打包方式。

- `getData()`（*Object*）

    返回向量数据。

## 相关类型\{#related-types}

以下提供了 `BaseVector` 的具体实现：

- [FloatVec](./BaseVector-FloatVec)

- [Int8Vec](./BaseVector-Int8Vec)

- [BinaryVec](./BaseVector-BinaryVec)

- [SparseFloatVec](./BaseVector-SparseFloatVec)

- [Float16Vec](./BaseVector-Float16Vec)

- [BFloat16Vec](./BaseVector-BFloat16Vec)

- [EmbeddedText](./BaseVector-EmbeddedText)

- [EmbeddingList](./EmbeddingList-EmbeddingList)

## 示例\{#example}

```java
import io.milvus.v2.service.vector.request.data.EmbeddingList;
import io.milvus.v2.service.vector.request.data.FloatVec;

EmbeddingList embeddingList = new EmbeddingList();
embeddingList.add(new FloatVec(new float[]{0.1f, 0.2f, 0.3f, 0.4f, 0.5f}));
```
