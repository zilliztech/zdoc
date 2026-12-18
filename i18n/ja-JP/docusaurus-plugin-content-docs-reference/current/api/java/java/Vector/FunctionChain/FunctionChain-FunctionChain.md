---
title: "FunctionChain | Java"
slug: /java/java/FunctionChain-FunctionChain
sidebar_label: "FunctionChain"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "FunctionChain インスタンスは、検索結果に適用される順序付きの rerank/refine プランです。`search()` 呼び出しの結果列を後処理する `map`、`sort`、`limit` の各操作を組み合わせます。 | Java"
type: docx
token: U0mKd1nlXoWkDqxf9zRcoURVnCb
sidebar_position: 1
keywords: 
  - ベクトルデータベースの例
  - RAG ベクトルデータベース
  - ベクトルデータベースとは
  - ベクトルデータベースとは
  - zilliz
  - zilliz cloud
  - クラウド
  - FunctionChain
  - javaV230
displayed_sidebar: javaSidebar

---

# FunctionChain

検索結果に適用される順序付きの rerank/refine プランです。`FunctionChain` は、`search()` 呼び出しの結果列を後処理する `map`、`sort`、`limit` の各操作を組み合わせます。

```java
io.milvus.v2.service.vector.request.FunctionChain
```

## コンストラクター\{#constructor}

このビルダーは、map、sort、limit の各操作から関数チェーンを構成します。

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

**ビルダーメソッド：**

- `stage(FunctionChainStage stage)`

    この関数チェーンが実行されるステージです。ステージが `null` の場合、`MilvusClientException` をスローします。詳細は、[FunctionChainStage](./FunctionChain-FunctionChainStage) を参照してください。

- `name(String name)`

    この関数チェーンの名前です。`null` が渡された場合は、空文字列が使用されます。

- `map(String output, FunctionChainExpr expr)`

    式から新しい出力列を計算する `map` 操作を追加します。詳細は、[FunctionChainExpr](./FunctionChain-FunctionChainExpr) を参照してください。

- `sort(String by, boolean desc, String tieBreakCol)`

    指定された列で結果を並べ替える `sort` 操作を追加します。タイブレーク列を省略するには、`tieBreakCol` に `null` を渡します。

- `limit(int limit)`

    先頭から指定された数の結果のみを保持する `limit` 操作を追加します。

- `limit(int limit, int offset)`

    先頭の指定された数の結果をスキップし、指定された数の結果のみを保持する `limit` 操作を追加します。

**戻り値の型：**

*FunctionChain*

**戻り値：**

**FunctionChain** インスタンスです。

**メソッド：**

- `FunctionChainStage getStage()`

    この関数チェーンが実行されるステージを返します。

- `String getName()`

    この関数チェーンの名前を返します。

- `List<FunctionChainOp> getOps()`

    この関数チェーンの順序付けられた操作リストを返します。

## 例\{#example}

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
