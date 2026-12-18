---
title: "Int8Vec | Java"
slug: /java/java/BaseVector-Int8Vec
sidebar_label: "Int8Vec"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "An int8 vector used in search and insert requests, where each byte represents one dimension of the vector. It implements BaseVector. | Java"
type: origin
token: shared-BaseVector-Int8Vec
displayed_sidebar: javaSidebar

---

# Int8Vec

An int8 vector used in search and insert requests, where each byte represents one dimension of the vector. It implements [BaseVector](./BaseVector-BaseVector).

```java
io.milvus.v2.service.vector.request.data.Int8Vec
```

## Constructor\{#constructor}

Constructs an int8 vector from a byte buffer or a byte array.

```java
Int8Vec(ByteBuffer data)
Int8Vec(byte[] data)
```

**RETURNS:**

An **Int8Vec** instance.

**METHODS:**

- `getPlaceholderType()` (*PlaceholderType*)

    Returns the placeholder type of an int8 vector, `PlaceholderType.Int8Vector`.

- `getData()` (*Object*)

    Returns the int8 vector data as a `ByteBuffer`.

## Example\{#example}

```java
import io.milvus.v2.service.vector.request.data.Int8Vec;

Int8Vec vec = new Int8Vec(new byte[]{1, 2, 3, 4});
```
