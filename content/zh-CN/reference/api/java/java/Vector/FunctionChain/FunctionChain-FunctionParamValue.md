---
title: "FunctionParamValue | Java"
slug: /java/java/FunctionChain-FunctionParamValue
sidebar_label: "FunctionParamValue"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "FunctionParamValue 实例是用于函数链表达式和操作参数的类型化值。 | Java"
type: docx
token: HYTwdAVAEo85oqxQPI4ctxErnDh
sidebar_position: 6
keywords: 
  - 视频相似度搜索
  - 向量检索
  - 音频相似度搜索
  - 弹性向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - FunctionParamValue
  - javaV230
displayed_sidebar: javaSidebar

---

# FunctionParamValue

用于函数链表达式和操作参数的类型化值。

```java
io.milvus.v2.service.vector.request.FunctionParamValue
```

## 方法\{#methods}

- `static FunctionParamValue of(boolean value)`

    创建布尔参数值。

- `static FunctionParamValue of(long value)`

    创建整数参数值。

- `static FunctionParamValue of(double value)`

    创建浮点数参数值。

- `static FunctionParamValue of(String value)`

    创建字符串参数值。

- `static FunctionParamValue of(byte[] value)`

    根据字节数组创建二进制参数值。

- `static FunctionParamValue of(ByteString value)`

    根据 protobuf `ByteString` 创建二进制参数值。

- `static FunctionParamValue ofArray(List<FunctionParamValue> values)`

    根据类型化值列表创建数组参数值。

- `static FunctionParamValue ofObject(Map<String, FunctionParamValue> fields)`

    根据字段值映射创建对象参数值。

- `static FunctionParamValue from(Object value)`

    通过从 Java 对象推断类型来创建参数值。

## 示例\{#example}

```java
import io.milvus.v2.service.vector.request.FunctionChainArg;
import io.milvus.v2.service.vector.request.FunctionChainExpr;
import io.milvus.v2.service.vector.request.FunctionParamValue;
import java.util.Arrays;

// Build a FunctionChainExpr with literal parameter values
FunctionChainExpr expr = FunctionChainExpr.builder()
        .name("num_combine")
        .arg(FunctionChainArg.col("$score"))
        .param("weights", Arrays.asList(FunctionParamValue.of(0.7), FunctionParamValue.of(0.3)))
        .build();
```

{/* category: Vector; action: CREATE; addedSince: v3.0.x */}
