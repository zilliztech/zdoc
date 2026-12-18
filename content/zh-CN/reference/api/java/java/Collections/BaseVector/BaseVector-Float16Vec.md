---
title: "Float16Vec | Java"
slug: /java/java/BaseVector-Float16Vec
sidebar_label: "Float16Vec"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "一种用于搜索和插入请求的 float16 向量，以半精度存储，因此每两个字节表示向量的一个维度。它实现了 BaseVector。 | Java"
type: origin
token: shared-BaseVector-Float16Vec
displayed_sidebar: javaSidebar

---

# Float16Vec

一种用于搜索和插入请求的 float16 向量，以半精度存储，因此每两个字节表示向量的一个维度。它实现了 [BaseVector](./BaseVector-BaseVector)。

```java
io.milvus.v2.service.vector.request.data.Float16Vec
```

## 构造函数\{#constructor}

从字节缓冲区、字节数组或 float32 数组构造 float16 向量（这些值会被转换为 float16 并存储在 `ByteBuffer` 中）。

```java
Float16Vec(ByteBuffer data)
Float16Vec(byte[] data)
Float16Vec(List<Float> data)
```

**返回：**

一个 **Float16Vec** 实例。

**方法：**

- `getPlaceholderType()`（*PlaceholderType*）

    返回 float16 向量的占位符类型，`PlaceholderType.Float16Vector`。

- `getData()`（*Object*）

    以 `ByteBuffer` 的形式返回 float16 向量数据。

## 示例\{#example}

```java
import io.milvus.v2.service.vector.request.data.Float16Vec;
import java.util.Arrays;

Float16Vec vec = new Float16Vec(Arrays.asList(0.1f, 0.2f, 0.3f, 0.4f));
```
