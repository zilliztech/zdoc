---
title: "EmbeddedText | Java"
slug: /java/java/BaseVector-EmbeddedText
sidebar_label: "EmbeddedText"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "一种嵌入文本，用于搜索存储在 Collection 的 struct 字段中的文本，其中服务器端会在搜索期间嵌入该文本。它实现了 BaseVector。 | Java"
type: origin
token: shared-BaseVector-EmbeddedText
displayed_sidebar: javaSidebar

---

# EmbeddedText

一种嵌入文本，用于搜索存储在 Collection 的 struct 字段中的文本，其中服务器端会在搜索期间嵌入该文本。它实现了 [BaseVector](./BaseVector-BaseVector)。

```java
io.milvus.v2.service.vector.request.data.EmbeddedText
```

## 构造函数\{#constructor}

从字符串构造嵌入文本。

```java
EmbeddedText(String data)
```

**返回：**

一个 **EmbeddedText** 实例。

**方法：**

- `getPlaceholderType()`（*PlaceholderType*）

    返回嵌入文本的占位符类型，即 `PlaceholderType.VarChar`。

- `getData()`（*Object*）

    以字符串形式返回文本数据。

## 示例\{#example}

```java
import io.milvus.v2.service.vector.request.data.EmbeddedText;

EmbeddedText text = new EmbeddedText("some text to search");
```
