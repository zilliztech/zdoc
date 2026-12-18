---
title: "getData() | Java"
slug: /java/java/EmbeddingList-getData
sidebar_label: "getData()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此 getter 返回此嵌入列表中包含的原始嵌入数据。该 getter 声明在 BaseVector 上。 | Java"
type: origin
token: shared-EmbeddingList-getData
displayed_sidebar: javaSidebar

---

# getData()

此 getter 返回此嵌入列表中包含的原始嵌入数据。该 getter 声明在 [BaseVector](./BaseVector-BaseVector) 上。

```java
public Object getData()
```

**返回类型：**

*Object*

**返回：**

此嵌入列表中包含的原始嵌入数据。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.service.vector.request.data.EmbeddingList;
import io.milvus.v2.service.vector.request.data.FloatVec;
import java.util.Arrays;

// Initialize an EmbeddingList
EmbeddingList embeddingList = new EmbeddingList();
embeddingList.add(new FloatVec(Arrays.asList(0.1f, 0.2f, 0.3f, 0.4f)));

// Get the underlying data
Object data = embeddingList.getData();
```
