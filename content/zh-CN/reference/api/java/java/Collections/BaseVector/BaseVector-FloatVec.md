---
title: "FloatVec | Java"
slug: /java/java/BaseVector-FloatVec
sidebar_label: "FloatVec"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "一种用于搜索和插入请求的浮点向量，其中每个元素表示向量的一个维度。它实现了 BaseVector。 | Java"
type: origin
token: shared-BaseVector-FloatVec
displayed_sidebar: javaSidebar

---

# FloatVec

一种用于搜索和插入请求的浮点向量，其中每个元素表示向量的一个维度。它实现了 [BaseVector](./BaseVector-BaseVector)。

```java
io.milvus.v2.service.vector.request.data.FloatVec
```

## 构造函数\{#constructor}

根据浮点值列表或浮点数组构造浮点向量。

```java
FloatVec(List<Float> data)
FloatVec(float[] data)
```

**返回：**

一个 **FloatVec** 实例。

**方法：**

- `getPlaceholderType()`（*PlaceholderType*）

    返回浮点向量的占位符类型，即 `PlaceholderType.FloatVector`。

- `getData()`（*Object*）

    以浮点值列表形式返回浮点向量数据。

## 示例\{#example}

```java
import io.milvus.v2.service.vector.request.data.FloatVec;

FloatVec vec = new FloatVec(new float[]{0.1f, 0.2f, 0.3f, 0.4f, 0.5f});
```
