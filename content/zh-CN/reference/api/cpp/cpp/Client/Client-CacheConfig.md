---
title: "CacheConfig | C++"
slug: /cpp/cpp/Client-CacheConfig
sidebar_label: "CacheConfig"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此类提供静态入口点，用于调整进程内 SDK 缓存。Schema 缓存和 Collection 时间戳缓存是进程级单例，会为每个 Collection 的条目维护一个有界 LRU。两者均默认为 `DEFAULT_CAPACITY`（4096）个条目，一旦超出配置的容量，就逐出最近最少使用的条目。 | C++"
type: origin
token: shared-Client-CacheConfig
displayed_sidebar: cppSidebar

---

# CacheConfig

此类提供静态入口点，用于调整进程内 SDK 缓存。Schema 缓存和 Collection 时间戳缓存是进程级单例，会为每个 Collection 的条目维护一个有界 LRU。两者均默认为 `DEFAULT_CAPACITY`（4096）个条目，一旦超出配置的容量，就逐出最近最少使用的条目。

```cpp
class CacheConfig {
 public:
    static Status SetCapacity(size_t capacity);
    static size_t GetCapacity();
};
```

**方法：**

- `static Status SetCapacity(size_t capacity)`

    设置两个缓存可存储的 Collection Schema 和时间戳的最大数量。`capacity` 必须大于 0；如果缩小到低于当前大小，将立即逐出条目。当容量无效时，返回 `INVALID_ARGUMENT` [Status](./Client-Status)。

- `static size_t GetCapacity()`

    返回 Collection Schema 和时间戳的当前最大缓存数量。通过 `SetCapacity()` 配置时，两个缓存共享同一个值。

**注意：**

- Collection 时间戳缓存为 `SESSION` 一致性级别提供支持。一旦客户端跟踪的 Collection 数量超过配置数量，最近最少使用的时间戳就会被逐出，并且对这些 Collection 的 `SESSION` 读取将回退到最终一致性，直到后续某次变更存储新时间戳。这与 pymilvus 一致，后者将两个缓存的上限均设为 4096。
- 这两个缓存有意由同一个共享容量决定大小；提高该容量会同时提高 `SESSION` 覆盖范围和 Schema 保留量。如果需要非常大的 `SESSION` 工作集，调用方应权衡额外的 Schema 内存与 Collection 数量。

## 示例\{#example}

在开始繁重工作负载之前提高共享缓存容量，随后再读回该值。

```cpp
#include "milvus/MilvusClientV2.h"

auto status = milvus::CacheConfig::SetCapacity(8192);
if (!status.IsOk()) {
    std::cerr << status.Message() << std::endl;
}

std::cout << "Cache capacity: " << milvus::CacheConfig::GetCapacity() << std::endl;
```
