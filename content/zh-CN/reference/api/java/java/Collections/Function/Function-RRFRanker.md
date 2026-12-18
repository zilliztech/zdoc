---
title: "RRFRanker | Java"
slug: /java/java/Function-RRFRanker
sidebar_label: "RRFRanker"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "RRFRanker 实例是一种重排函数，通过倒数排名融合合并多次搜索的结果，并通过额外参数扩展 Function 类。 | Java"
type: docx
token: AVK9dgWG5oqvmgxYkxocGKLqnWb
sidebar_position: 45
keywords: 
  - Milvus
  - Zilliz
  - Milvus 向量 Database
  - Milvus 数据库
  - Zilliz
  - Zilliz Cloud
  - 云
  - RRFRanker
  - javaV230
displayed_sidebar: javaSidebar

---

# RRFRanker

**RRFRanker** 类继承自 **[Function](./Function-Function)** 类，并提供额外参数。

```java
public class RRFRanker extends CreateCollectionReq.Function
```

## 请求语法\{#request-syntax}

**注意：** `RRFRanker(int k)` 构造函数已弃用。请改用 `RRFRanker.builder().k(int k)`。

```java
RRFRanker.builder()
    .name(String name)
    .description(String description)
    .params(Map<String, String> params)
    .k(int k)
    .build()
```

**构建器方法：**

- `name(String name)`

    函数的名称。此标识符用于在查询和 Collection 中引用该函数。

- `description(String description)`

    函数用途的简要说明。此说明可用于编写文档，或在较大项目中提高清晰度，其默认值为空字符串。

- `params(Map<String, String> params)`

    一组用于配置函数属性的键值对。

- `k(int k)`

    用于控制文档排名影响的平滑参数；`k` 值越高，对靠前排名的敏感度越低。该值的范围为 `1` 到 `16383`，默认为 `60`。

**返回类型：**

*RRFRanker*

**返回：**

一个 RRF 重排器实例。

## 示例\{#example}

```java
import io.milvus.v2.service.collection.request.CreateCollectionReq.Function;
import io.milvus.v2.service.vector.request.ranker.RRFRanker;
import io.milvus.common.clientenum.FunctionType;
import java.util.Collections;

// use the RRFRanker class
RRFRanker.builder()
    .k(60)
    .build();

// Instead, you can use the Function class as well
CreateCollectionReq.Function rr = CreateCollectionReq.Function.builder()
    .functionType(FunctionType.RERANK)
    .param("strategy", "rrf")
    .param("params", "{\"k\": 60}")
    .build();
```
