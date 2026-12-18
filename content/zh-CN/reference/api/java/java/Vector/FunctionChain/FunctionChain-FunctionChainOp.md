---
title: "FunctionChainOp | Java"
slug: /java/java/FunctionChain-FunctionChainOp
sidebar_label: "FunctionChainOp"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "FunctionChainOp 实例是函数链管道中的单个操作，例如 `map`、`sort` 或 `limit`。 | Java"
type: docx
token: A6jodK8uxonu3Gx8pS6ccsJtnte
sidebar_position: 4
keywords: 
  - Milvus 基准测试
  - 托管 Milvus
  - Serverless 向量 Database
  - Milvus 开源
  - Zilliz
  - Zilliz Cloud
  - 云
  - FunctionChainOp
  - javaV230
displayed_sidebar: javaSidebar

---

# FunctionChainOp

函数链管道中的单个操作，例如 `map`、`sort` 或 `limit`。

```java
io.milvus.v2.service.vector.request.FunctionChainOp
```

**常量：**

- **OP_MAP**

    `"map"` 操作名称。

- **OP_SORT**

    `"sort"` 操作名称。

- **OP_LIMIT**

    `"limit"` 操作名称。
## 构造函数\{#constructor}

此构建器创建一个函数链操作，包含可选的表达式、输入、输出和参数。

```java
FunctionChainOp.builder()
    .op(String op)
    .expr(FunctionChainExpr expr)
    .inputs(List<String> inputs)
    .outputs(List<String> outputs)
    .params(Map<String, FunctionParamValue> params)
    .build()
```

**构建器方法：**

- `op(String op)`

    操作名称，例如 `"map"`、`"sort"`、`"limit"`。

- `expr(FunctionChainExpr expr)`

    附加到此操作的函数表达式。请参见 [FunctionChainExpr](./FunctionChain-FunctionChainExpr)。

- `inputs(List<String> inputs)`

    此操作的输入列。

- `outputs(List<String> outputs)`

    此操作的输出列。

- `params(Map<String, FunctionParamValue> params)`

    此操作的命名参数。请参见 [FunctionParamValue](./FunctionChain-FunctionParamValue)。

**返回类型：**

*FunctionChainOp*

**方法：**

- `String getOp()`

    返回操作名称。

- `FunctionChainExpr getExpr()`

    返回已附加的函数表达式。

- `List<String> getInputs()`

    返回此操作的输入列。

- `List<String> getOutputs()`

    返回此操作的输出列。

- `Map<String, FunctionParamValue> getParams()`

    返回此操作的命名参数。

## 示例\{#example}

```java
import io.milvus.v2.service.vector.request.FunctionChainOp;
import java.util.Collections;

// Build a FunctionChainOp
FunctionChainOp op = FunctionChainOp.builder()
        .op(FunctionChainOp.OP_SORT)
        .inputs(Collections.singletonList("$score"))
        .build();
```

{/* category: Vector; action: CREATE; addedSince: v3.0.x */}
