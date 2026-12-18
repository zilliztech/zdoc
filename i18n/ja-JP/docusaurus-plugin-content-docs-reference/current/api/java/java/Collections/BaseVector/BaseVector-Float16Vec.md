---
title: "Float16Vec | Java"
slug: /java/java/BaseVector-Float16Vec
sidebar_label: "Float16Vec"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "検索および挿入リクエストで使用される float16 ベクトルです。半精度で格納され、2 バイトごとにベクトルの 1 次元を表します。BaseVector を実装します。 | Java"
type: origin
token: shared-BaseVector-Float16Vec
displayed_sidebar: javaSidebar

---

# Float16Vec

検索および挿入リクエストで使用される float16 ベクトルです。半精度で格納され、2 バイトごとにベクトルの 1 次元を表します。[BaseVector](./BaseVector-BaseVector) を実装します。

```java
io.milvus.v2.service.vector.request.data.Float16Vec
```

## コンストラクター\{#constructor}

バイトバッファー、バイト配列、または float32 配列から float16 ベクトルを構築します（値は float16 にキャストされ、`ByteBuffer` に格納されます）。

```java
Float16Vec(ByteBuffer data)
Float16Vec(byte[] data)
Float16Vec(List<Float> data)
```

**戻り値:**

**Float16Vec** のインスタンスです。

**メソッド:**

- `getPlaceholderType()`（*PlaceholderType*）

    float16 ベクトルのプレースホルダータイプである `PlaceholderType.Float16Vector` を返します。

- `getData()`（*Object*）

    float16 ベクトルのデータを `ByteBuffer` として返します。

## 例\{#example}

```java
import io.milvus.v2.service.vector.request.data.Float16Vec;
import java.util.Arrays;

Float16Vec vec = new Float16Vec(Arrays.asList(0.1f, 0.2f, 0.3f, 0.4f));
```
