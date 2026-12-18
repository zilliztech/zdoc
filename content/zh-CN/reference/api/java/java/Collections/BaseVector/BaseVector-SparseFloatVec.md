---
title: "SparseFloatVec | Java"
slug: /java/java/BaseVector-SparseFloatVec
sidebar_label: "SparseFloatVec"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "用于搜索和插入请求的稀疏浮点向量，以从维度索引到数值的有序映射形式存储，因此只需提供非零维度。它实现了 BaseVector。 | Java"
type: origin
token: shared-BaseVector-SparseFloatVec
displayed_sidebar: javaSidebar

---

# SparseFloatVec

用于搜索和插入请求的稀疏浮点向量，以从维度索引到数值的有序映射形式存储，因此只需提供非零维度。它实现了 [BaseVector](./BaseVector-BaseVector)。

```java
io.milvus.v2.service.vector.request.data.SparseFloatVec
```

## 构造函数\{#constructor}

根据维度索引到数值的有序映射构造稀疏浮点向量。

```java
SparseFloatVec(SortedMap<Long, Float> data)
```

**返回：**

**SparseFloatVec** 实例。

**方法：**

- `getPlaceholderType()`（*PlaceholderType*）

    返回稀疏浮点向量的占位符类型，`PlaceholderType.SparseFloatVector`。

- `getData()`（*Object*）

    以从维度索引到数值的映射形式返回稀疏浮点向量数据。

## 示例\{#example}

```java
import io.milvus.v2.service.vector.request.data.SparseFloatVec;
import java.util.TreeMap;

TreeMap<Long, Float> data = new TreeMap<>();
data.put(1L, 0.5f);
data.put(5L, 1.2f);
SparseFloatVec vec = new SparseFloatVec(data);
```
