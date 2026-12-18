---
title: "FunctionChainOp | Java"
slug: /java/java/FunctionChain-FunctionChainOp
sidebar_label: "FunctionChainOp"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "FunctionChainOp インスタンスは、`map`、`sort`、`limit` などの関数チェーンパイプラインにおける単一の操作です。 | Java"
type: docx
token: A6jodK8uxonu3Gx8pS6ccsJtnte
sidebar_position: 4
keywords: 
  - Milvus ベンチマーク
  - マネージド Milvus
  - Serverless ベクトルデータベース
  - Milvus オープンソース
  - zilliz
  - zilliz cloud
  - クラウド
  - FunctionChainOp
  - javaV230
displayed_sidebar: javaSidebar

---

# FunctionChainOp

関数チェーンパイプライン内の単一の操作です（例：`map`、`sort`、`limit`）。

```java
io.milvus.v2.service.vector.request.FunctionChainOp
```

**定数：**

- **OP_MAP**

    `"map"` 操作の名前です。

- **OP_SORT**

    `"sort"` 操作の名前です。

- **OP_LIMIT**

    `"limit"` 操作の名前です。
## コンストラクター\{#constructor}

このビルダーは、オプションの式、入力、出力、およびパラメーターを含む関数チェーン操作を作成します。

```java
FunctionChainOp.builder()
    .op(String op)
    .expr(FunctionChainExpr expr)
    .inputs(List<String> inputs)
    .outputs(List<String> outputs)
    .params(Map<String, FunctionParamValue> params)
    .build()
```

**ビルダーメソッド：**

- `op(String op)`

    操作名です。例：`"map"`、`"sort"`、`"limit"`。

- `expr(FunctionChainExpr expr)`

    この操作にアタッチされた関数式です。詳細は、[FunctionChainExpr](./FunctionChain-FunctionChainExpr) を参照してください。

- `inputs(List<String> inputs)`

    この操作の入力列です。

- `outputs(List<String> outputs)`

    この操作の出力列です。

- `params(Map<String, FunctionParamValue> params)`

    この操作の名前付きパラメーターです。詳細は、[FunctionParamValue](./FunctionChain-FunctionParamValue) を参照してください。

**戻り値の型：**

*FunctionChainOp*

**メソッド：**

- `String getOp()`

    操作名を返します。

- `FunctionChainExpr getExpr()`

    アタッチされた関数式を返します。

- `List<String> getInputs()`

    この操作の入力列を返します。

- `List<String> getOutputs()`

    この操作の出力列を返します。

- `Map<String, FunctionParamValue> getParams()`

    この操作の名前付きパラメーターを返します。

## 例\{#example}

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
