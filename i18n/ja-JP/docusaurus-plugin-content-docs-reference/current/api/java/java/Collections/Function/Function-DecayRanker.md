---
title: "DecayRanker | Java"
slug: /java/java/Function-DecayRanker
sidebar_label: "DecayRanker"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "DecayRanker インスタンスは、数値フィールドの値に基づいて検索ランキングを調整するリランク関数であり、追加パラメーターで Function クラスを拡張します。 | Java"
type: docx
token: Knf4dT9GFopG6Hx89JKcl9CLnWN
sidebar_position: 40
keywords: 
  - スパースベクトル
  - ベクトル次元
  - ANN 検索
  - ベクトル埋め込みとは
  - zilliz
  - zilliz cloud
  - クラウド
  - DecayRanker
  - javaV230
displayed_sidebar: javaSidebar

---

# DecayRanker

**DecayRanker** クラスは **[Function](./Function-Function)** クラスを継承し、追加のパラメーターを提供します。

```java
public class DecayRanker extends CreateCollectionReq.Function
```

## コンストラクター\{#constructor}

このコンストラクターは、Decay ランカーのインスタンスを作成するために設計された新しい `DecayRanker` インスタンスを初期化します。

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

**ビルダーメソッド：**

- `name(String name)`

    関数の名前です。この識別子は、クエリおよびコレクション内で関数を参照するために使用されます。

- `description(String description)`

    関数の目的の簡単な説明です。ドキュメント作成や、より大規模なプロジェクトでの明確化に役立ち、デフォルトでは空の文字列になります。

- `functionType(FunctionType functionType)`

    生データを処理する関数の種類です。**DecayRanker** の場合は、`FunctionType.RERANK` に設定します。[FunctionType](./Function-FunctionType) を参照してください。

- `inputFieldNames(List<String> inputFieldNames)`

    ベクトル表現への変換が必要な生データを含むフィールドの名前です。`FunctionType.RERANK` を使用する関数では、このパラメーターは 1 つのフィールド名のみを受け付けます。

- `params(Map<String, String> params)`

    関数のプロパティを設定するキーと値のペアのセットです。

- `function(String function)`

    作成する Decay ランカーの種類です。指定可能な値は `gauss`、`exp`、`linear` です。

- `origin(Number origin)`

    Decay スコアの計算基準となる参照点です。この値にあるアイテムには、最大の関連度スコアが付与されます。時間ベースの Decay では、時間単位がコレクションデータと一致している必要があります。

- `scale(Number scale)`

    関連度が `decay` の値まで低下する距離または時間です。関連度が低下する速さを制御します。時間ベースの Decay では、時間単位がコレクションデータと一致している必要があります。値が大きいほど関連度の低下は緩やかになり、値が小さいほど低下は急になります。

- `offset(Number offset)`

    `origin` の周囲にある「減衰なしゾーン」では、アイテムが完全なスコア（Decay スコア = 1.0）を維持します。

    時間ベースの Decay では、時間単位がコレクションデータと一致している必要があります。

    `origin` のこの範囲内にあるアイテムは、最大の関連度を維持します。

- `decay(Number decay)`

    `scale` の距離におけるスコア値であり、曲線の急峻さを制御します。値が小さいほど低下曲線は急になり、値が大きいほど低下曲線は緩やかになります。

    0 から 1 の間である必要があります。

**戻り値の型：**

*DecayRanker*

**戻り値：**

Decay ランカーのインスタンスです。

## 例\{#example}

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
