---
title: "BinaryVec | Java"
slug: /java/java/BaseVector-BinaryVec
sidebar_label: "BinaryVec"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "一种用于搜索和插入请求的二进制向量，其中原始字节的每个位表示向量的一个维度。它实现了 BaseVector。 | Java"
type: origin
token: shared-BaseVector-BinaryVec
displayed_sidebar: javaSidebar

---

# BinaryVec

一种用于搜索和插入请求的二进制向量，其中原始字节的每个位表示向量的一个维度。它实现了 [BaseVector](./BaseVector-BaseVector)。

```java
io.milvus.v2.service.vector.request.data.BinaryVec
```

## 构造函数\{#constructor}

从字节缓冲区或字节数组构造二进制向量。

```java
BinaryVec(ByteBuffer data)
BinaryVec(byte[] data)
```

**返回：**

一个 **BinaryVec** 实例。

**方法：**

- `getPlaceholderType()` (*PlaceholderType*)

    返回二进制向量的占位符类型 `PlaceholderType.BinaryVector`。

- `getData()` (*Object*)

    以 `ByteBuffer` 形式返回二进制向量数据。

## 示例\{#example}

```java
import io.milvus.v2.service.vector.request.data.BinaryVec;

BinaryVec vec = new BinaryVec(new byte[]{0x01, 0x02, 0x04, 0x08});
```
