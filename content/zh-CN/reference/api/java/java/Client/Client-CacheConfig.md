---
title: "CacheConfig | Java"
slug: /java/java/Client-CacheConfig
sidebar_label: "CacheConfig"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "进程级 Collection 缓存的高级配置入口。SDK 会在进程内缓存 Collection Schema，以及用于 SESSION 一致性的每个 Collection 的会话时间戳。这两个缓存均设有容量上限，并采用 LRU 淘汰机制；`setCapacity()` 会将两个缓存的容量配置为相同值。 | Java"
type: origin
token: shared-Client-CacheConfig
displayed_sidebar: javaSidebar

---

# CacheConfig

进程级 Collection 缓存的高级配置入口。SDK 会在进程内缓存 Collection Schema，以及用于 SESSION 一致性的每个 Collection 的会话时间戳。这两个缓存均设有容量上限，并采用 LRU 淘汰机制；`setCapacity()` 会将两个缓存的容量配置为相同值。

```java
io.milvus.v2.common.CacheConfig
```

**方法：**

- `setCapacity(int capacity)`

    将两个进程级 Collection 缓存（Schema 缓存和 Collection 时间戳缓存）的容量设为同一值。如果 `capacity` 不为正数，则抛出 `IllegalArgumentException`。处理数量极多的 Collection（例如 10,000 个）的应用程序，可以调高这两个缓存的容量，以免常用 Collection 被淘汰。

- `getCapacity()`

    返回进程级 Collection 缓存的容量。通过 `setCapacity()` 配置时，这些缓存会保持相同的容量。

**常量：**

- **DEFAULT_CAPACITY** (4096)

    两个进程级 Collection 缓存的默认最大缓存条目数，与 4,096 个条目的默认值一致。

## 示例\{#example}

```java
import io.milvus.v2.common.CacheConfig;

// Raise the process-wide collection cache capacity for deployments with many collections
CacheConfig.setCapacity(10000);
int capacity = CacheConfig.getCapacity(); // returns 10000

// The default capacity is 4096
int defaultCapacity = CacheConfig.DEFAULT_CAPACITY;
```

{/* category: Client; action: CREATE; addedSince: v3.0.x */}
