---
title: "getFunctions() | Java"
slug: /java/java/FunctionScore-getFunctions
sidebar_label: "getFunctions()"
beta: false
added_since: v2.6.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "此操作返回此 FunctionScore 对象中定义的函数列表。 | Java"
type: docx
token: RsqKdZaMnoHbaRxYr1fcqRbRnth
sidebar_position: 3
keywords: 
  - 向量维度
  - ANN 搜索
  - 什么是向量嵌入
  - 向量 Database 教程
  - Zilliz
  - Zilliz Cloud
  - 云
  - getFunctions()
  - javaV230
displayed_sidebar: javaSidebar

---

# getFunctions()

此 getter 返回此 [FunctionScore](./FunctionScore-FunctionScore) 对象中定义的函数列表。

```java
public List<CreateCollectionReq.Function> getFunctions()
```

**返回类型：**

*List&lt;CreateCollectionReq.Function&gt;*

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.common.clientenum.FunctionType;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.vector.request.FunctionScore;
import java.util.List;

// Build a rerank function
CreateCollectionReq.Function func = CreateCollectionReq.Function.builder()
        .functionType(FunctionType.RERANK)
        .name("boost")
        .param("reranker", "boost")
        .param("weight", "0.5")
        .build();

// Add the function to a FunctionScore and retrieve the function list
FunctionScore score = FunctionScore.builder()
    .addFunction(func)
    .build();
List<CreateCollectionReq.Function> functions = score.getFunctions();
```
