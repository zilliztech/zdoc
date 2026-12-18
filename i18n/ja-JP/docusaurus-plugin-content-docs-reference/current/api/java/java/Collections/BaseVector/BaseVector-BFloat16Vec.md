---
title: "BFloat16Vec | Java"
slug: /java/java/BaseVector-BFloat16Vec
sidebar_label: "BFloat16Vec"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "検索および挿入リクエストで使用される bfloat16 ベクトルです。2 バイトごとにベクトルの 1 次元を表すように、bfloat16 精度で格納されます。BaseVector を実装します。 | Java"
type: origin
token: shared-BaseVector-BFloat16Vec
displayed_sidebar: javaSidebar

---

# BFloat16Vec

検索および挿入リクエストで使用される bfloat16 ベクトルです。2 バイトごとにベクトルの 1 次元を表すように、bfloat16 精度で格納されます。[BaseVector](./BaseVector-BaseVector) を実装します。

```java
io.milvus.v2.service.vector.request.data.BFloat16Vec
```

## コンストラクター\{#constructor}

バイトバッファー、バイト配列、または float32 配列から bfloat16 ベクトルを構築します（値は bfloat16 にキャストされ、`ByteBuffer` に格納されます）。

```java
BFloat16Vec(ByteBuffer data)
BFloat16Vec(byte[] data)
BFloat16Vec(List<Float> data)
```

**戻り値：**

**BFloat16Vec** のインスタンスです。

**メソッド：**

- `getPlaceholderType()`（*PlaceholderType*）

    bfloat16 ベクトルのプレースホルダータイプである `PlaceholderType.BFloat16Vector` を返します。

- `getData()`（*Object*）

    bfloat16 ベクトルデータを `ByteBuffer` として返します。

## 例\{#example}

```java
import io.milvus.v2.service.vector.request.data.BFloat16Vec;
import java.util.Arrays;

BFloat16Vec vec = new BFloat16Vec(Arrays.asList(0.1f, 0.2f, 0.3f, 0.4f));
```
