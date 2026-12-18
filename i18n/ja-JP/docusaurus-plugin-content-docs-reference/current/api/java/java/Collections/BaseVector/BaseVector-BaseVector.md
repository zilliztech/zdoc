---
title: "BaseVector | Java"
slug: /java/java/BaseVector-BaseVector
sidebar_label: "BaseVector"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "検索および挿入リクエストで使用できる、float、binary、sparse float、int8、float16、bfloat16 などのベクトルを含むすべてのベクトルデータ型の基底インターフェースです。 | Java"
type: origin
token: shared-BaseVector-BaseVector
displayed_sidebar: javaSidebar

---

# BaseVector

検索および挿入リクエストで使用できる、float、binary、sparse float、int8、float16、bfloat16 などのベクトルを含むすべてのベクトルデータ型の基底インターフェースです。

```java
io.milvus.v2.service.vector.request.data.BaseVector
```

**メソッド：**

- `getPlaceholderType()`（*PlaceholderType*）

    ベクトルのプレースホルダータイプを返します。これは、リクエスト内でベクトルデータがどのようにパックされるかを示します。

- `getData()`（*Object*）

    ベクトルデータを返します。

## 関連する型\{#related-types}

`BaseVector` の具象実装として、以下を使用できます。

- [FloatVec](./BaseVector-FloatVec)

- [Int8Vec](./BaseVector-Int8Vec)

- [BinaryVec](./BaseVector-BinaryVec)

- [SparseFloatVec](./BaseVector-SparseFloatVec)

- [Float16Vec](./BaseVector-Float16Vec)

- [BFloat16Vec](./BaseVector-BFloat16Vec)

- [EmbeddedText](./BaseVector-EmbeddedText)

- [EmbeddingList](./EmbeddingList-EmbeddingList)

## 例\{#example}

```java
import io.milvus.v2.service.vector.request.data.EmbeddingList;
import io.milvus.v2.service.vector.request.data.FloatVec;

EmbeddingList embeddingList = new EmbeddingList();
embeddingList.add(new FloatVec(new float[]{0.1f, 0.2f, 0.3f, 0.4f, 0.5f}));
```
