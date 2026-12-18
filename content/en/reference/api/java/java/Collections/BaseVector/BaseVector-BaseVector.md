---
title: "BaseVector | Java"
slug: /java/java/BaseVector-BaseVector
sidebar_label: "BaseVector"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "The base interface for all vector data types that can be used in search and insert requests, such as float, binary, sparse float, int8, float16, and bfloat16 vectors. | Java"
type: origin
token: shared-BaseVector-BaseVector
displayed_sidebar: javaSidebar

---

# BaseVector

The base interface for all vector data types that can be used in search and insert requests, such as float, binary, sparse float, int8, float16, and bfloat16 vectors.

```java
io.milvus.v2.service.vector.request.data.BaseVector
```

**METHODS:**

- `getPlaceholderType()` (*PlaceholderType*)

    Returns the placeholder type of the vector, which describes how the vector data is packed in the request.

- `getData()` (*Object*)

    Returns the vector data.

## Related types\{#related-types}

The following concrete implementations of `BaseVector` are available:

- [FloatVec](./BaseVector-FloatVec)

- [Int8Vec](./BaseVector-Int8Vec)

- [BinaryVec](./BaseVector-BinaryVec)

- [SparseFloatVec](./BaseVector-SparseFloatVec)

- [Float16Vec](./BaseVector-Float16Vec)

- [BFloat16Vec](./BaseVector-BFloat16Vec)

- [EmbeddedText](./BaseVector-EmbeddedText)

- [EmbeddingList](./EmbeddingList-EmbeddingList)

## Example\{#example}

```java
import io.milvus.v2.service.vector.request.data.EmbeddingList;
import io.milvus.v2.service.vector.request.data.FloatVec;

EmbeddingList embeddingList = new EmbeddingList();
embeddingList.add(new FloatVec(new float[]{0.1f, 0.2f, 0.3f, 0.4f, 0.5f}));
```
