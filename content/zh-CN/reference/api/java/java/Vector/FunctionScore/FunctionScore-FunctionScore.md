---
title: "FunctionScore | Java"
slug: /java/java/FunctionScore-FunctionScore
sidebar_label: "FunctionScore"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "一个 FunctionScore 实例是由用作重排器的 `Function` 实例组成的列表。 | Java"
type: docx
token: QwsCdrceioo36Bxu2ricF15knUh
sidebar_position: 2
keywords: 
  - 异常检测
  - 句子转换器
  - 推荐系统
  - 信息检索
  - Zilliz
  - Zilliz Cloud
  - 云
  - FunctionScore
  - javaV230
displayed_sidebar: javaSidebar

---

# FunctionScore

一个 `FunctionScore` 实例是由用作重排器的 `Function` 实例组成的列表。

```java
io.milvus.v2.service.vector.request.FunctionScore
```

## 构造函数\{#constructor}

此构造函数会初始化一个新的 `FunctionScore` 实例，其中包含一个或多个重排器。

```java
FunctionScore.builder()
    .functions(List<CreateCollectionReq.Function> functions)
    .params(Map<String, String> params)
    .build()
```

**构建器方法：**

- `functions(List<CreateCollectionReq.Function> functions)`

    由 `Function` 实例组成的列表。请参见 [Function](./Function-Function)。boost 样式的重排器可以作为 [BoostRanker](./Function-BoostRanker) 提供。

- `params(Map<String, String> params)`

    用于控制所指定函数如何协同工作的额外参数。对于 Boost ranker，您可以设置以下参数：

    - `boost_mode`（String）

        指定所设权重如何影响任何匹配 Entity 的分数。可选值包括：

        - `Multiple`

            表示加权值等于匹配 Entity 的原始分数乘以指定权重。

            这是默认值。

        - `Sum`

            表示加权值等于匹配 Entity 的原始分数与指定权重之和。

    - `function_mode`（String）

        指定如何处理来自各个 Boost Ranker 的加权值。可选值包括：

        - `Multiplify`

            表示匹配 Entity 的最终分数等于所有 Boost Ranker 的加权值之积。

            这是默认值。

        - `Sum`

            表示匹配 Entity 的最终分数等于所有 Boost Ranker 的加权值之和。

**返回类型：**

*FunctionScore*

**返回：**

一个 **FunctionScore** 实例。

## 示例\{#example}

```java
import io.milvus.common.clientenum.FunctionType;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.vector.request.FunctionScore;
import io.milvus.v2.service.vector.request.SearchReq;
import io.milvus.v2.service.vector.request.data.FloatVec;
import java.util.Collections;

CreateCollectionReq.Function ranker = CreateCollectionReq.Function.builder()
        .functionType(FunctionType.RERANK)
        .name("boost")
        .param("reranker", "boost")
        .param("weight", "0.5")
        .build();

SearchReq searchReq = SearchReq.builder()
        .collectionName("my_collection")
        .data(Collections.singletonList(new FloatVec(new float[]{0.1f, 0.2f, 0.3f, 0.4f, 0.5f})))
        .functionScore(FunctionScore.builder()
                .addFunction(ranker)
                .build())
        .build();
```
