---
title: "FloatVec | Java"
slug: /java/java/BaseVector-FloatVec
sidebar_label: "FloatVec"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "A float vector used in search and insert requests, where each element represents one dimension of the vector. It implements BaseVector. | Java"
type: origin
token: shared-BaseVector-FloatVec
displayed_sidebar: javaSidebar

---

# FloatVec

A float vector used in search and insert requests, where each element represents one dimension of the vector. It implements [BaseVector](./BaseVector-BaseVector).

```java
io.milvus.v2.service.vector.request.data.FloatVec
```

## Constructor\{#constructor}

Constructs a float vector from a list of float values or a float array.

```java
FloatVec(List<Float> data)
FloatVec(float[] data)
```

**RETURNS:**

A **FloatVec** instance.

**METHODS:**

- `getPlaceholderType()` (*PlaceholderType*)

    Returns the placeholder type of a float vector, `PlaceholderType.FloatVector`.

- `getData()` (*Object*)

    Returns the float vector data as a list of float values.

## Example\{#example}

```java
import io.milvus.v2.service.vector.request.data.FloatVec;

FloatVec vec = new FloatVec(new float[]{0.1f, 0.2f, 0.3f, 0.4f, 0.5f});
```
