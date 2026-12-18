---
title: "BFloat16Vec | Java"
slug: /java/java/BaseVector-BFloat16Vec
sidebar_label: "BFloat16Vec"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "一种用于搜索和插入请求的 bfloat16 向量，以 bfloat16 精度存储，因此每两个字节表示向量的一个维度。它实现了 BaseVector。 | Java"
type: origin
token: shared-BaseVector-BFloat16Vec
displayed_sidebar: javaSidebar

---

# BFloat16Vec

一种用于搜索和插入请求的 bfloat16 向量，以 bfloat16 精度存储，因此每两个字节表示向量的一个维度。它实现了 [BaseVector](./BaseVector-BaseVector)。

```java
io.milvus.v2.service.vector.request.data.BFloat16Vec
```

## 构造函数\{#constructor}

从字节缓冲区、字节数组或 float32 数组构造 bfloat16 向量（其中的值会转换为 bfloat16 并存储在 `ByteBuffer` 中）。

```java
BFloat16Vec(ByteBuffer data)
BFloat16Vec(byte[] data)
BFloat16Vec(List<Float> data)
```

**返回：**

一个 **BFloat16Vec** 实例。

**方法：**

- `getPlaceholderType()`（*PlaceholderType*）

    返回 bfloat16 向量的占位符类型，即 `PlaceholderType.BFloat16Vector`。

- `getData()`（*Object*）

    以 `ByteBuffer` 形式返回 bfloat16 向量数据。

## 示例\{#example}

```java
import io.milvus.v2.service.vector.request.data.BFloat16Vec;
import java.util.Arrays;

BFloat16Vec vec = new BFloat16Vec(Arrays.asList(0.1f, 0.2f, 0.3f, 0.4f));
```
