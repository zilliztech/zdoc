---
title: "getPlaceholderType() | Java"
slug: /java/java/EmbeddingList-getPlaceholderType
sidebar_label: "getPlaceholderType()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此 getter 返回嵌入列表的占位符类型，用于指示向量数据格式。该 getter 声明于 BaseVector。 | Java"
type: origin
token: shared-EmbeddingList-getPlaceholderType
displayed_sidebar: javaSidebar

---

# getPlaceholderType()

此 getter 返回嵌入列表的占位符类型，用于指示向量数据格式。该 getter 声明于 [BaseVector](./BaseVector-BaseVector)。

```java
public PlaceholderType getPlaceholderType()
```

**返回：**

*PlaceholderType*

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.service.vector.request.data.EmbeddingList;
import io.milvus.v2.service.vector.request.data.FloatVec;
import io.milvus.grpc.PlaceholderType;
import java.util.Arrays;

// Initialize an EmbeddingList
EmbeddingList embeddingList = new EmbeddingList();
embeddingList.add(new FloatVec(Arrays.asList(0.1f, 0.2f, 0.3f, 0.4f)));

// Get the placeholder type
PlaceholderType type = embeddingList.getPlaceholderType();
```
