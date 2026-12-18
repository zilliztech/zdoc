---
title: "FunctionChainExpr | Java"
slug: /java/java/FunctionChain-FunctionChainExpr
sidebar_label: "FunctionChainExpr"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "FunctionChainExpr インスタンスは、`numcombine`、`decay`、`rounddecimal` などの関数チェーン操作で使用される関数呼び出し式です。 | Java"
type: docx
token: RyvBdUjTKo2sF4xtwoRc2FNbn3d
sidebar_position: 3
keywords: 
  - 動画検索
  - AI ハルシネーション
  - AI エージェント
  - セマンティック検索
  - zilliz
  - zilliz cloud
  - クラウド
  - FunctionChainExpr
  - javaV230
displayed_sidebar: javaSidebar

---

# FunctionChainExpr

関数チェーン操作（`num_combine`、`decay`、`round_decimal` など）で使用される関数呼び出し式です。

```java
io.milvus.v2.service.vector.request.FunctionChainExpr
```

## コンストラクター\{#constructor}

このビルダーは、名前、引数、名前付きパラメーターを持つ関数式を作成します。

```java
FunctionChainExpr.builder()
    .name(String name)
    .arg(FunctionChainArg arg)
    .param(String key, Object value)
    .build()
```

**ビルダーメソッド：**

- `name(String name)`

    式の名前です。例：`"num_combine"`。

- `arg(FunctionChainArg arg)`

    列参照またはリテラルを引数として追加します。詳細は、[FunctionChainArg](./FunctionChain-FunctionChainArg) を参照してください。

- `param(String key, Object value)`

    式の名前付きパラメーターを設定します。

**戻り値の型：**

*FunctionChainExpr*

**メソッド：**

- `String getName()`

    式の名前を返します。

- `List<FunctionChainArg> getArgs()`

    式の引数を返します。

- `Map<String, FunctionParamValue> getParams()`

    式の名前付きパラメーターを返します。

## 例\{#example}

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
