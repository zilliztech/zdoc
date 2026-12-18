---
title: "WeightedRanker | Java"
slug: /java/java/Function-WeightedRanker
sidebar_label: "WeightedRanker"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "WeightedRanker 实例是一种重排函数，它通过对多个搜索路径的加权得分求平均值来对结果重新评分，并通过额外参数扩展 Function 类。 | Java"
type: docx
token: WNqcdscscoj64pxr24jcITJKnLb
sidebar_position: 46
keywords: 
  - Milvus 开源
  - Milvus 如何工作
  - Zilliz 向量 Database
  - Zilliz Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - WeightedRanker
  - javaV230
displayed_sidebar: javaSidebar

---

# WeightedRanker

**WeightedRanker** 类继承自 **[Function](./Function-Function)** 类，并提供额外参数。

```java
public class WeightedRanker extends CreateCollectionReq.Function
```

## 请求语法\{#request-syntax}

**注意：** `WeightedRanker(List<Float> weights)` 构造函数已弃用。请改用 `WeightedRanker.builder().weights(List<Float> weights)`。

```java
WeightedRanker.builder()
    .name(String name)
    .description(String description)
    .functionType(FunctionType functionType)
    .params(Map<String, String> params)
    .weights(List<Float> weights)
    .build()
```

**构建器方法：**

- `name(String name)`

    函数的名称。此标识符用于在查询和 Collection 中引用该函数。

- `description(String description)`

    函数用途的简要说明。该说明可用于编写文档，或提高较大项目中的清晰度。该值默认为空字符串。

- `params(Map<String, String> params)`

    一组用于配置函数属性的键值对。

- `weights(List<Float> weights)`

    与每个搜索路径对应的权重数组；数组中的每个值的范围为 `0` 到 `1`。

**返回类型：**

*WeightedRanker*

**返回：**

一个加权重排器实例。

## 示例\{#example}

```java
import io.milvus.v2.service.collection.request.CreateCollectionReq.Function;
import io.milvus.v2.service.vector.request.ranker.WeightedRanker;
import io.milvus.common.clientenum.FunctionType;
import java.util.Arrays;
import java.util.Collections;

// use the WeightedRanker class
WeightedRanker.builder()
    .weights(Arrays.asList(0.4f, 0.6f))
    .build();

// Instead, you can use the Function class as well
CreateCollectionReq.Function rr = CreateCollectionReq.Function.builder()
    .functionType(FunctionType.RERANK)
    .param("strategy", "weighted")
    .param("params", "{\"weights\": [0.4, 0.6]}")
    .build();
```
