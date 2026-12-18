---
title: "CacheConfig | Java"
slug: /java/java/Client-CacheConfig
sidebar_label: "CacheConfig"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "プロセス全体のコレクションキャッシュに対する高度な設定エントリポイントです。SDK は、コレクションスキーマ用のインプロセスキャッシュと、SESSION 整合性に使用されるコレクションごとのセッションタイムスタンプ用のインプロセスキャッシュを保持します。どちらのキャッシュも容量に上限があり、LRU 方式でエビクションされます。`setCapacity()` は、両方のキャッシュの容量を同じ値に設定します。 | Java"
type: origin
token: shared-Client-CacheConfig
displayed_sidebar: javaSidebar

---

# CacheConfig

プロセス全体のコレクションキャッシュに対する高度な設定エントリポイントです。SDK は、コレクションスキーマ用のインプロセスキャッシュと、SESSION 整合性に使用されるコレクションごとのセッションタイムスタンプ用のインプロセスキャッシュを保持します。どちらのキャッシュも容量に上限があり、LRU 方式でエビクションされます。`setCapacity()` は、両方のキャッシュの容量を同じ値に設定します。

```java
io.milvus.v2.common.CacheConfig
```

**メソッド：**

- `setCapacity(int capacity)`

    プロセス全体の両方のコレクションキャッシュ（スキーマキャッシュとコレクションタイムスタンプキャッシュ）の容量を同じ値に設定します。`capacity` が正の値でない場合は、`IllegalArgumentException` をスローします。非常に多数のコレクション（例えば 1 万個）を扱うアプリケーションでは、頻繁に使用されるコレクションがエビクションされないよう、容量を引き上げることができます。

- `getCapacity()`

    プロセス全体のコレクションキャッシュの容量を返します。`setCapacity()` で設定した場合、キャッシュは同じ容量に維持されます。

**定数：**

- **DEFAULT_CAPACITY**（4096）

    プロセス全体の両方のコレクションキャッシュに対する、キャッシュされるエントリのデフォルトの最大数です。4096 件のデフォルトと一致します。

## 例\{#example}

```java
import io.milvus.v2.common.CacheConfig;

// Raise the process-wide collection cache capacity for deployments with many collections
CacheConfig.setCapacity(10000);
int capacity = CacheConfig.getCapacity(); // returns 10000

// The default capacity is 4096
int defaultCapacity = CacheConfig.DEFAULT_CAPACITY;
```

{/* category: Client; action: CREATE; addedSince: v3.0.x */}
