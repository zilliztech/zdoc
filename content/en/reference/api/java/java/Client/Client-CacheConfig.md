---
title: "CacheConfig | Java"
slug: /java/java/Client-CacheConfig
sidebar_label: "CacheConfig"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Advanced configuration entry point for the process-wide collection caches. The SDK keeps in-process caches for collection schemas and for the per-collection session timestamps used by SESSION consistency. Both caches are capacity-bounded with LRU eviction; `setCapacity()` configures both caches to the same capacity. | Java"
type: origin
token: shared-Client-CacheConfig
displayed_sidebar: javaSidebar

---

# CacheConfig

Advanced configuration entry point for the process-wide collection caches. The SDK keeps in-process caches for collection schemas and for the per-collection session timestamps used by SESSION consistency. Both caches are capacity-bounded with LRU eviction; `setCapacity()` configures both caches to the same capacity.

```java
io.milvus.v2.common.CacheConfig
```

**METHODS:**

- `setCapacity(int capacity)`

    Sets the capacity of both process-wide collection caches (schema cache and collection timestamp cache) to the same value. Throws `IllegalArgumentException` if `capacity` is not positive. Applications working with a very large number of collections (for example ten thousand) may raise the capacities so that frequently used collections are not evicted.

- `getCapacity()`

    Returns the capacity of the process-wide collection caches. The caches are kept at the same capacity when configured through `setCapacity()`.

**Constants:**

- **DEFAULT_CAPACITY** (4096)

    The default maximum number of cached entries for both process-wide collection caches, matching the 4096-entry default.

## Example\{#example}

```java
import io.milvus.v2.common.CacheConfig;

// Raise the process-wide collection cache capacity for deployments with many collections
CacheConfig.setCapacity(10000);
int capacity = CacheConfig.getCapacity(); // returns 10000

// The default capacity is 4096
int defaultCapacity = CacheConfig.DEFAULT_CAPACITY;
```

{/* category: Client; action: CREATE; addedSince: v3.0.x */}
