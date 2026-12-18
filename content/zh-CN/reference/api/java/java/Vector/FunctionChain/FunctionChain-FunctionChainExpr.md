---
title: "FunctionChainExpr | Java"
slug: /java/java/FunctionChain-FunctionChainExpr
sidebar_label: "FunctionChainExpr"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "FunctionChainExpr 实例是供函数链操作使用的函数调用表达式，例如 `numcombine`、`decay` 或 `rounddecimal`。 | Java"
type: docx
token: RyvBdUjTKo2sF4xtwoRc2FNbn3d
sidebar_position: 3
keywords: 
  - 视频搜索
  - AI 幻觉
  - AI Agent
  - 语义搜索
  - zilliz
  - zilliz cloud
  - 云
  - FunctionChainExpr
  - javaV230
displayed_sidebar: javaSidebar

---

# FunctionChainExpr

供函数链操作使用的函数调用表达式，例如 `num_combine`、`decay` 或 `round_decimal`。

```java
io.milvus.v2.service.vector.request.FunctionChainExpr
```

## 构造函数\{#constructor}

此构建器用于创建包含名称、参数和命名参数的函数表达式。

```java
FunctionChainExpr.builder()
    .name(String name)
    .arg(FunctionChainArg arg)
    .param(String key, Object value)
    .build()
```

**构建器方法：**

- `name(String name)`

    表达式名称，例如 `"num_combine"`。

- `arg(FunctionChainArg arg)`

    追加一个参数，该参数可以是列引用或字面量。请参见 [FunctionChainArg](./FunctionChain-FunctionChainArg)。

- `param(String key, Object value)`

    设置表达式的命名参数。

**返回类型：**

*FunctionChainExpr*

**方法：**

- `String getName()`

    返回表达式名称。

- `List<FunctionChainArg> getArgs()`

    返回表达式的参数。

- `Map<String, FunctionParamValue> getParams()`

    返回表达式的命名参数。

## 示例\{#example}

```java
import io.milvus.v2.service.vector.request.FunctionChainArg;
import io.milvus.v2.service.vector.request.FunctionChainExpr;

// Build a FunctionChainExpr with arguments
FunctionChainExpr expr = FunctionChainExpr.builder()
        .name("num_combine")
        .arg(FunctionChainArg.col("$score"))
        .arg(FunctionChainArg.col("freshness"))
        .param("mode", "weighted")
        .build();
```

{/* category: Vector; action: CREATE; addedSince: v3.0.x */}
