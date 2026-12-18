---
title: "RRFRanker | Java"
slug: /java/java/Function-RRFRanker
sidebar_label: "RRFRanker"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "RRFRanker インスタンスは、Reciprocal Rank Fusion によって複数の検索結果を統合するリランク関数であり、追加のパラメーターで Function クラスを拡張します。 | Java"
type: docx
token: AVK9dgWG5oqvmgxYkxocGKLqnWb
sidebar_position: 45
keywords: 
  - Milvus
  - Zilliz
  - Milvus ベクトルデータベース
  - Milvus データベース
  - zilliz
  - zilliz cloud
  - クラウド
  - RRFRanker
  - javaV230
displayed_sidebar: javaSidebar

---

# RRFRanker

**RRFRanker** クラスは **[Function](./Function-Function)** クラスを継承し、追加のパラメーターを提供します。

```java
public class RRFRanker extends CreateCollectionReq.Function
```

## リクエスト構文\{#request-syntax}

**注記：** `RRFRanker(int k)` コンストラクターは非推奨です。代わりに `RRFRanker.builder().k(int k)` を使用してください。

```java
RRFRanker.builder()
    .name(String name)
    .description(String description)
    .params(Map<String, String> params)
    .k(int k)
    .build()
```

**ビルダーメソッド：**

- `name(String name)`

    関数の名前です。この識別子は、クエリおよびコレクション内で関数を参照するために使用されます。

- `description(String description)`

    関数の目的についての簡単な説明です。ドキュメント作成や大規模なプロジェクトでの明確化に役立ち、デフォルトは空の文字列です。

- `params(Map<String, String> params)`

    関数のプロパティを設定するキーと値のペアのセットです。

- `k(int k)`

    ドキュメントのランクの影響を制御するスムージングパラメーターです。`k` を大きくすると、上位ランクへの感度が低下します。値の範囲は `1` から `16383` までで、デフォルトは `60` です。

**戻り値の型：**

*RRFRanker*

**戻り値：**

RRF ランカーのインスタンスです。

## 例\{#example}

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
