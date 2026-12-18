---
title: "DecayRanker | Java"
slug: /java/java/Function-DecayRanker
sidebar_label: "DecayRanker"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "DecayRanker 实例是一种重排函数，它根据数值字段值调整搜索排名，并通过额外参数扩展 Function 类。 | Java"
type: docx
token: Knf4dT9GFopG6Hx89JKcl9CLnWN
sidebar_position: 40
keywords: 
  - 稀疏向量
  - 向量维度
  - ANN 搜索
  - 什么是向量嵌入
  - zilliz
  - zilliz cloud
  - 云
  - DecayRanker
  - javaV230
displayed_sidebar: javaSidebar

---

# DecayRanker

**DecayRanker** 类继承自 **[Function](./Function-Function)** 类，并提供额外参数。

```java
public class DecayRanker extends CreateCollectionReq.Function
```

## 构造函数\{#constructor}

此构造函数用于初始化一个新的 `DecayRanker` 实例，以创建衰减重排器实例。

```java
DecayRanker.builder()
    .name(String name)
    .description(String description)
    .functionType(FunctionType functionType)
    .inputFieldNames(List<String> inputFieldNames)
    .params(Map<String, String> params)
    .function(String function)
    .origin(Number origin)
    .scale(Number scale)
    .offset(Number offset)
    .decay(Number decay)
    .build();
```

**构建器方法：**

- `name(String name)`

    函数的名称。此标识符用于在查询和 Collection 中引用该函数。

- `description(String description)`

    函数用途的简要说明。可用于编写文档或提高大型项目中的清晰度，默认值为空字符串。

- `functionType(FunctionType functionType)`

    用于处理原始数据的函数类型。对于 **DecayRanker**，请将其设置为 `FunctionType.RERANK`。请参见 [FunctionType](./Function-FunctionType)。

- `inputFieldNames(List<String> inputFieldNames)`

    包含需要转换为向量表示的原始数据的字段名称。对于使用 `FunctionType.RERANK` 的函数，此参数仅接受一个字段名。

- `params(Map<String, String> params)`

    一组用于配置函数属性的键值对。

- `function(String function)`

    要创建的衰减重排器类型。可选值为：`gauss`、`exp` 和 `linear`。

- `origin(Number origin)`

    计算衰减分数的参考点。处于该值的项目将获得最大相关性分数。对于基于时间的衰减，时间单位必须与您的 Collection 数据一致。

- `scale(Number scale)`

    相关性降至 `decay` 值时的距离或时间。用于控制相关性下降的速度。对于基于时间的衰减，时间单位必须与您的 Collection 数据一致。值越大，相关性下降越平缓；值越小，相关性下降越陡峭。

- `offset(Number offset)`

    在 `origin` 周围的“无衰减区”，其中的项目保持满分（衰减分数 = 1.0）。

    对于基于时间的衰减，时间单位必须与您的 Collection 数据一致。

    位于 `origin` 此范围内的项目保持最大相关性。

- `decay(Number decay)`

    位于 `scale` 距离处的分数值，用于控制曲线的陡峭程度。值越小，衰减曲线越陡峭；值越大，衰减曲线越平缓。

    必须在 0 到 1 之间。

**返回类型：**

*DecayRanker*

**返回：**

衰减重排器实例。

## 示例\{#example}

```java
import io.milvus.v2.service.collection.request.CreateCollectionReq.Function;
import io.milvus.v2.service.vector.request.ranker.DecayRanker;
import io.milvus.common.clientenum.FunctionType;
import java.util.Collections;

// use the DecayRanker class
DecayRanker.builder()
    .function("gauss")
    .name("time decay")
    .inputFieldNames(Collections.singletonList("timestamp"))
    .origin(1000)
    .scale(10000)
    .offset(24)
    .decay(0.5)
    .build();

// Instead, you can use the Function class as well
CreateCollectionReq.Function rr = CreateCollectionReq.Function.builder()
    .functionType(FunctionType.RERANK)
    .name("time_decay")
    .description("time decay")
    .inputFieldNames(Collections.singletonList("timestamp"))
    .param("reranker", "decay")
    .param("function", "gauss")
    .param("origin", "1000")
    .param("scale", "10000")
    .param("offset", "24")
    .param("decay", "0.5")
    .build();
```
