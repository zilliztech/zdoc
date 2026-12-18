---
title: "FloatVec | Java"
slug: /java/java/BaseVector-FloatVec
sidebar_label: "FloatVec"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "検索および挿入リクエストで使用される浮動小数点ベクトルです。各要素がベクトルの 1 次元を表します。BaseVector を実装します。 | Java"
type: origin
token: shared-BaseVector-FloatVec
displayed_sidebar: javaSidebar

---

# FloatVec

検索および挿入リクエストで使用される浮動小数点ベクトルです。各要素がベクトルの 1 次元を表します。[BaseVector](./BaseVector-BaseVector) を実装します。

```java
io.milvus.v2.service.vector.request.data.FloatVec
```

## コンストラクター\{#constructor}

float 値のリストまたは float 配列から浮動小数点ベクトルを構築します。

```java
FloatVec(List<Float> data)
FloatVec(float[] data)
```

**戻り値:**

**FloatVec** のインスタンスです。

**メソッド:**

- `getPlaceholderType()`（*PlaceholderType*）

    浮動小数点ベクトルのプレースホルダータイプである `PlaceholderType.FloatVector` を返します。

- `getData()`（*Object*）

    浮動小数点ベクトルのデータを float 値のリストとして返します。

## 例\{#example}

```java
import io.milvus.v2.service.vector.request.data.FloatVec;

FloatVec vec = new FloatVec(new float[]{0.1f, 0.2f, 0.3f, 0.4f, 0.5f});
```
