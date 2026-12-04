---
title: "CacheConfig | Rust"
slug: /rust/rust/Client-CacheConfig
sidebar_label: "CacheConfig"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "用于调整进程级 Schema 缓存和最近一次 DML 时间戳缓存的静态入口。 | Rust"
type: origin
token: shared-Client-CacheConfig
sidebar_position: 10
keywords: 
  - CacheConfig
  - 缓存
  - 容量
  - set_capacity
  - get_capacity
  - Schema 缓存
  - 时间戳缓存
displayed_sidebar: rustSidebar

---

# CacheConfig

用于调整进程级 Schema 缓存和最近一次 DML 时间戳缓存的静态入口。

```rust
use milvus::v2::CacheConfig;
```

两个缓存均受 LRU 上限约束；当缓存超出配置的容量时，会逐出最近最少使用的条目。默认值为 `DEFAULT_CAPACITY` 个条目，与 pymilvus 一致；Java 和 C++ SDK 对时间戳缓存不设上限，因此这一上限是为与 pymilvus 保持一致而有意设置的。请在高负载开始前调用 `set_capacity` 来提高或降低该上限；将其缩小到低于当前大小时会立即逐出条目。

逐出时间戳会使客户端失去最后写入保证：在下一次 DML 记录新时间戳之前，该 Collection 的 SESSION（以及默认）一致性读取会回退到 `ts=1`。与 Schema 缓存不同，被逐出的时间戳无法从服务器重新加载，因此，依赖跨多个 Collection 的 SESSION 一致性的应用应相应地通过 `set_capacity` 设置缓存大小。

**方法：**

- `DEFAULT_CAPACITY: usize`

    进程级 Schema 缓存和最近一次 DML 时间戳缓存的默认容量，以条目数计。默认为 `4096`。

- `set_capacity(capacity: usize) -> Result<()>`

    设置进程级 Schema 缓存和最近一次 DML 时间戳缓存的容量。两次调整会在共享锁下原子地完成，因此并发调用方不会使这些缓存处于不同容量。当 `capacity` 为零时，返回校验 `Error`。

- `get_capacity() -> usize`

    返回进程级 Schema 缓存和最近一次 DML 时间戳缓存的容量。两个缓存共享相同的最大条目数。

## 示例\{#example}

```rust
use milvus::v2::prelude::*;

CacheConfig::set_capacity(8192)?;
assert_eq!(CacheConfig::get_capacity(), 8192);
```
