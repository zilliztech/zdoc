---
title: "getPlaceholderType() | Java"
slug: /java/java/EmbeddingList-getPlaceholderType
sidebar_label: "getPlaceholderType()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このゲッターは、埋め込みリストのプレースホルダータイプを返します。これは、ベクトルデータの形式を示します。このゲッターは BaseVector で宣言されています。 | Java"
type: origin
token: shared-EmbeddingList-getPlaceholderType
displayed_sidebar: javaSidebar

---

# getPlaceholderType()

このゲッターは、埋め込みリストのプレースホルダータイプを返します。これは、ベクトルデータの形式を示します。このゲッターは [BaseVector](./BaseVector-BaseVector) で宣言されています。

```java
public PlaceholderType getPlaceholderType()
```

**戻り値：**

*PlaceholderType*

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.service.vector.request.data.EmbeddingList;
import io.milvus.v2.service.vector.request.data.FloatVec;
import io.milvus.grpc.PlaceholderType;
import java.util.Arrays;

// Initialize an EmbeddingList
EmbeddingList embeddingList = new EmbeddingList();
embeddingList.add(new FloatVec(Arrays.asList(0.1f, 0.2f, 0.3f, 0.4f)));

// Get the placeholder type
PlaceholderType type = embeddingList.getPlaceholderType();
```
