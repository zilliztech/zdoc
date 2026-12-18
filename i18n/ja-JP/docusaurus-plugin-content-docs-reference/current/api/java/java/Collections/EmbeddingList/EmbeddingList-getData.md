---
title: "getData() | Java"
slug: /java/java/EmbeddingList-getData
sidebar_label: "getData()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このゲッターは、この埋め込みリストに含まれる生の埋め込みデータを返します。このゲッターは BaseVector で宣言されています。 | Java"
type: origin
token: shared-EmbeddingList-getData
displayed_sidebar: javaSidebar

---

# getData()

このゲッターは、この埋め込みリストに含まれる生の埋め込みデータを返します。このゲッターは [BaseVector](./BaseVector-BaseVector) で宣言されています。

```java
public Object getData()
```

**戻り値の型：**

*Object*

**戻り値：**

この埋め込みリストに含まれる生の埋め込みデータです。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.service.vector.request.data.EmbeddingList;
import io.milvus.v2.service.vector.request.data.FloatVec;
import java.util.Arrays;

// Initialize an EmbeddingList
EmbeddingList embeddingList = new EmbeddingList();
embeddingList.add(new FloatVec(Arrays.asList(0.1f, 0.2f, 0.3f, 0.4f)));

// Get the underlying data
Object data = embeddingList.getData();
```
