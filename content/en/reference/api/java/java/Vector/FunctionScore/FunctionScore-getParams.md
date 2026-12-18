---
title: "getParams() | Java"
slug: /java/java/FunctionScore-getParams
sidebar_label: "getParams()"
beta: false
added_since: v2.6.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "This operation returns the parameters map of this FunctionScore object. | Java"
type: docx
token: DUJsdflImor0joxV14ecSwpnnDb
sidebar_position: 4
keywords: 
  - AI chatbots
  - cosine distance
  - what is a vector database
  - vectordb
  - zilliz
  - zilliz cloud
  - cloud
  - getParams()
  - javaV230
displayed_sidebar: javaSidebar

---

# getParams()

This getter returns the parameters map of this [FunctionScore](./FunctionScore-FunctionScore) object.

```java
public Map<String, String> getParams()
```

**RETURNS:**

*Map&lt;String, String&gt;*

**EXCEPTIONS:**

- **[MilvusClientException](./Client-MilvusClientException)**

    This exception will be raised when any error occurs during this operation.

## Example\{#example}

```java
import io.milvus.v2.service.vector.request.FunctionScore;
import java.util.Collections;
import java.util.Map;

// Build a FunctionScore with parameters
FunctionScore score = FunctionScore.builder()
    .params(Collections.singletonMap("weight", "0.8"))
    .build();
Map<String, String> params = score.getParams();
```
