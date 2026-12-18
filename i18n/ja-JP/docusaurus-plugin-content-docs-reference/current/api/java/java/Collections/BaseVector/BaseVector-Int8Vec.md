---
title: "Int8Vec | Java"
slug: /java/java/BaseVector-Int8Vec
sidebar_label: "Int8Vec"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "検索および挿入リクエストで使用される int8 ベクトルです。各バイトがベクトルの 1 次元を表します。BaseVector を実装します。 | Java"
type: origin
token: shared-BaseVector-Int8Vec
displayed_sidebar: javaSidebar

---

# Int8Vec

検索および挿入リクエストで使用される int8 ベクトルです。各バイトがベクトルの 1 次元を表します。[BaseVector](./BaseVector-BaseVector) を実装します。

```java
io.milvus.v2.service.vector.request.data.Int8Vec
```

## コンストラクター\{#constructor}

バイトバッファーまたはバイト配列から int8 ベクトルを構築します。

```java
Int8Vec(ByteBuffer data)
Int8Vec(byte[] data)
```

**戻り値:**

**Int8Vec** のインスタンスです。

**メソッド:**

- `getPlaceholderType()`（*PlaceholderType*）

    int8 ベクトルのプレースホルダータイプである `PlaceholderType.Int8Vector` を返します。

- `getData()`（*Object*）

    int8 ベクトルのデータを `ByteBuffer` として返します。

## 例\{#example}

```java
import io.milvus.v2.service.vector.request.data.Int8Vec;

Int8Vec vec = new Int8Vec(new byte[]{1, 2, 3, 4});
```
