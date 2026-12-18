---
title: "Int8Vec | Java"
slug: /java/java/BaseVector-Int8Vec
sidebar_label: "Int8Vec"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "一个用于搜索和插入请求的 int8 向量，其中每个字节表示该向量的一个维度。它实现了 BaseVector。 | Java"
type: origin
token: shared-BaseVector-Int8Vec
displayed_sidebar: javaSidebar

---

# Int8Vec

一个用于搜索和插入请求的 int8 向量，其中每个字节表示该向量的一个维度。它实现了 [BaseVector](./BaseVector-BaseVector)。

```java
io.milvus.v2.service.vector.request.data.Int8Vec
```

## 构造函数\{#constructor}

从字节缓冲区或字节数组构造 int8 向量。

```java
Int8Vec(ByteBuffer data)
Int8Vec(byte[] data)
```

**返回：**

一个 **Int8Vec** 实例。

**方法：**

- `getPlaceholderType()` (*PlaceholderType*)

    返回 int8 向量的占位符类型，即 `PlaceholderType.Int8Vector`。

- `getData()` (*Object*)

    以 `ByteBuffer` 的形式返回 int8 向量数据。

## 示例\{#example}

```java
import io.milvus.v2.service.vector.request.data.Int8Vec;

Int8Vec vec = new Int8Vec(new byte[]{1, 2, 3, 4});
```
