---
title: "BoostRanker | Java"
slug: /java/java/Function-BoostRanker
sidebar_label: "BoostRanker"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "BoostRanker 实例是一种重排函数，可提升与过滤表达式匹配的 Entity 的得分，并通过额外参数扩展 Function 类。 | Java"
type: docx
token: Gl75dvp4MoxJRAxNsPYcdtunnFc
sidebar_position: 39
keywords: 
  - 什么是 Milvus
  - Milvus Database
  - Milvus Lite
  - Milvus 基准测试
  - Zilliz
  - Zilliz Cloud
  - 云
  - BoostRanker
  - javaV230
displayed_sidebar: javaSidebar

---

import Admonition from '@theme/Admonition';

# BoostRanker

BoostRanker 继承自 **[Function](./Function-Function)** 类，并提供额外参数。

```java
public class BoostRanker extends CreateCollectionReq.Function
```

## 请求语法\{#request-syntax}

```java
BoostRanker.builder()
    .name(String name)
    .description(String description)
    .inputFieldNames(List<String> inputFieldNames)
    .params(Map<String, String> params)
    .filter(String filter)
    .weight(Float weight)
    .randomScoreSeed(Long randomScoreSeed)
    .randomScoreField(String randomScoreField)
    .build()
```

**构建器方法：**

- `name(String name)`

    函数的名称。此标识符用于在查询和 Collection 中引用该函数。

- `description(String description)`

    函数用途的简要说明。此说明可用于编写文档，或提高较大项目中的清晰度，其默认值为空字符串。

- `inputFieldNames(List<String> inputFieldNames)`

    包含需要转换为向量表示的原始数据的字段名称。对于使用 `FunctionType.RERANK` 的函数，此参数仅接受一个字段名称。

- `params(Map<String, String> params)`

    一组用于配置函数属性的键值对。

- `filter(String filter)`

    将用于在搜索结果 Entity 中匹配 Entity 的过滤表达式。它可以是 [过滤表达式概览](https://milvus.io/docs/boolean.md) 中提及的任何有效基本过滤表达式。

    <Admonition type="info" icon="📘" title="Notes">

    仅使用基本运算符，例如 `==`、`>` 或 `<`。使用高级运算符（例如 `text_match` 或 `phrase_match`）会降低搜索性能。

    </Admonition>

- `weight(Float weight)`

    该权重将乘以原始搜索结果中任何匹配 Entity 的得分。

    该值应为浮点数。

    - 要强调匹配 Entity 的重要性，请将其设置为能够提高得分的值。

    - 要降低匹配 Entity 的排名，请将此参数设置为能够降低其得分的值。

- `randomScoreSeed(Long randomScoreSeed)`

    与 `randomScoreField(String randomScoreField)` 配合使用的随机函数，用于随机生成 `0` 到 `1` 之间的值。

    您应指定一个初始值来启动伪随机数生成器（PRNG）。

- `randomScoreField(String randomScoreField)`

    与 `randomScoreSeed(Long randomScoreSeed)` 配合使用的随机函数，用于随机生成 `0` 到 `1` 之间的值。

    您应指定一个字段的名称，其值将用作生成随机数的随机因子。具有唯一值的字段即可满足要求。

**返回类型：**

*BoostRanker*

**返回：**

一个 BoostRanker 实例。

## 示例\{#example}

```java
import io.milvus.v2.service.collection.request.CreateCollectionReq.Function;
import io.milvus.v2.service.vector.request.ranker.BoostRanker;
import io.milvus.common.clientenum.FunctionType;
import java.util.Collections;
import java.util.Map;

// use the ModelRanker class
BoostRanker boost = BoostRanker.builder()
    .name("xxx_boost")
    .description("boost on xxx")
    .filter("xxx == 2")
    .weight(0.5f)
    .randomScoreSeed(123L)
    .randomScoreField("id")
    .build();

// Instead, you can use the Function class as well
Function boostFunc = Function.builder()
    .functionType(FunctionType.RERANK)
    .name("xxx_boost")
    .description("boost on xxx")
    .param("reranker", "boost")
    .param("filter", "xxx == 2")
    .param("weight", "0.5")
    .param("random_score", "{\"seed\": 123, \"field\": \"id\"}")
    .build();
```
