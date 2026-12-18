---
title: "BinaryVec | Java"
slug: /java/java/BaseVector-BinaryVec
sidebar_label: "BinaryVec"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "検索および挿入リクエストで使用されるバイナリベクトルです。生のバイト列の各ビットがベクトルの 1 次元を表します。BaseVector を実装します。 | Java"
type: origin
token: shared-BaseVector-BinaryVec
displayed_sidebar: javaSidebar

---

# BinaryVec

検索および挿入リクエストで使用されるバイナリベクトルです。生のバイト列の各ビットがベクトルの 1 次元を表します。[BaseVector](./BaseVector-BaseVector) を実装します。

```java
io.milvus.v2.service.vector.request.data.BinaryVec
```

## コンストラクター\{#constructor}

バイトバッファーまたはバイト配列からバイナリベクトルを構築します。

```java
BinaryVec(ByteBuffer data)
BinaryVec(byte[] data)
```

**戻り値:**

**BinaryVec** のインスタンスです。

**メソッド:**

- `getPlaceholderType()`（*PlaceholderType*）

    バイナリベクトルのプレースホルダータイプである `PlaceholderType.BinaryVector` を返します。

- `getData()`（*Object*）

    バイナリベクトルのデータを `ByteBuffer` として返します。

## 例\{#example}

```java
import io.milvus.v2.service.vector.request.data.BinaryVec;

BinaryVec vec = new BinaryVec(new byte[]{0x01, 0x02, 0x04, 0x08});
```
