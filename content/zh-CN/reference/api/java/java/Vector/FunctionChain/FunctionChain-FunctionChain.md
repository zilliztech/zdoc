---
title: "FunctionChain | Java"
slug: /java/java/FunctionChain-FunctionChain
sidebar_label: "FunctionChain"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "FunctionChain 实例是应用于搜索结果的有序重排序/refine 方案。它组合了 `map`、`sort` 和 `limit` 操作，用于对 `search()` 调用的结果列进行后处理。 | Java"
type: docx
token: U0mKd1nlXoWkDqxf9zRcoURVnCb
sidebar_position: 1
keywords: 
  - 向量 Database 示例
  - RAG 向量 Database
  - 什么是向量 Database
  - 什么是向量 Database
  - zilliz
  - Zilliz Cloud
  - 云
  - FunctionChain
  - javaV230
displayed_sidebar: javaSidebar

---

# FunctionChain

应用于搜索结果的有序重排序/refine 方案。`FunctionChain` 组合了 `map`、`sort` 和 `limit` 操作，用于对 `search()` 调用的结果列进行后处理。

```java
io.milvus.v2.service.vector.request.FunctionChain
```

## 构造函数\{#constructor}

此构建器通过 map、sort 和 limit 操作组合函数链。

```java
FunctionChain.builder()
    .stage(FunctionChainStage stage)
    .name(String name)
    .map(String output, FunctionChainExpr expr)
    .sort(String by, boolean desc, String tieBreakCol)
    .limit(int limit)
    .limit(int limit, int offset)
    .build()
```

**构建器方法：**

- `stage(FunctionChainStage stage)`

    此函数链运行的执行阶段。如果该阶段为 `null`，则抛出 `MilvusClientException`。请参见 [FunctionChainStage](./FunctionChain-FunctionChainStage)。

- `name(String name)`

    此函数链的名称。如果传入 `null`，则使用空字符串。

- `map(String output, FunctionChainExpr expr)`

    添加一个 `map` 操作，用于根据表达式计算新的输出列。请参见 [FunctionChainExpr](./FunctionChain-FunctionChainExpr)。

- `sort(String by, boolean desc, String tieBreakCol)`

    添加一个 `sort` 操作，用于按指定列对结果进行排序。为 `tieBreakCol` 传入 `null` 可省略用于打破平局的列。

- `limit(int limit)`

    添加一个 `limit` 操作，从开头开始仅保留指定数量的结果。

- `limit(int limit, int offset)`

    添加一个 `limit` 操作，跳过指定数量的开头结果，仅保留指定数量的结果。

**返回类型：**

*FunctionChain*

**返回：**

**FunctionChain** 实例。

**方法：**

- `FunctionChainStage getStage()`

    返回此函数链运行的执行阶段。

- `String getName()`

    返回此函数链的名称。

- `List<FunctionChainOp> getOps()`

    返回此函数链的有序操作列表。

## 示例\{#example}

```java
import io.milvus.v2.service.vector.request.FunctionChain;
import io.milvus.v2.service.vector.request.FunctionChainArg;
import io.milvus.v2.service.vector.request.FunctionChainExpr;
import io.milvus.v2.service.vector.request.FunctionChainStage;
import java.util.Arrays;
import java.util.Collections;

// Build a FunctionChain that reranks and reorders search results
FunctionChain chain = FunctionChain.builder()
        .stage(FunctionChainStage.L2_RERANK)
        .name("fresh_popular_rerank")
        .map("$score", FunctionChainExpr.builder()
                .name("num_combine")
                .arg(FunctionChainArg.col("$score"))
                .arg(FunctionChainArg.col("freshness"))
                .param("mode", "weighted")
                .param("weights", Arrays.asList(0.7, 0.2, 0.1))
                .build())
        .sort("$score", true, "$id")
        .limit(10)
        .build();
```

{/* category: Vector; action: CREATE; addedSince: v3.0.x */}
