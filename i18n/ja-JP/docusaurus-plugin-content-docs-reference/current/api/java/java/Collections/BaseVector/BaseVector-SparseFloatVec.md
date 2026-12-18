---
title: "SparseFloatVec | Java"
slug: /java/java/BaseVector-SparseFloatVec
sidebar_label: "SparseFloatVec"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "検索および挿入リクエストで使用されるスパース float ベクトルです。次元インデックスから値へのソート済みマップとして格納されるため、非ゼロの次元のみを指定する必要があります。BaseVector を実装します。 | Java"
type: origin
token: shared-BaseVector-SparseFloatVec
displayed_sidebar: javaSidebar

---

# SparseFloatVec

検索および挿入リクエストで使用されるスパース float ベクトルです。次元インデックスから値へのソート済みマップとして格納されるため、非ゼロの次元のみを指定する必要があります。[BaseVector](./BaseVector-BaseVector) を実装します。

```java
io.milvus.v2.service.vector.request.data.SparseFloatVec
```

## コンストラクター\{#constructor}

次元インデックスから値へのソート済みマップから、スパース float ベクトルを構築します。

```java
SparseFloatVec(SortedMap<Long, Float> data)
```

**戻り値：**

**SparseFloatVec** のインスタンスです。

**メソッド：**

- `getPlaceholderType()`（*PlaceholderType*）

    スパース float ベクトルのプレースホルダータイプである `PlaceholderType.SparseFloatVector` を返します。

- `getData()`（*Object*）

    スパース float ベクトルのデータを、次元インデックスから値へのマップとして返します。

## 例\{#example}

```java
import io.milvus.v2.service.vector.request.data.SparseFloatVec;
import java.util.TreeMap;

TreeMap<Long, Float> data = new TreeMap<>();
data.put(1L, 0.5f);
data.put(5L, 1.2f);
SparseFloatVec vec = new SparseFloatVec(data);
```
