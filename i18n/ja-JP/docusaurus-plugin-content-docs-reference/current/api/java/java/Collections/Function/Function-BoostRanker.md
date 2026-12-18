---
title: "BoostRanker | Java"
slug: /java/java/Function-BoostRanker
sidebar_label: "BoostRanker"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "BoostRanker インスタンスは、フィルター式に一致するエンティティのスコアをブーストするリランク関数であり、追加のパラメーターで Function クラスを拡張します。 | Java"
type: docx
token: Gl75dvp4MoxJRAxNsPYcdtunnFc
sidebar_position: 39
keywords: 
  - Milvus とは
  - Milvus データベース
  - Milvus Lite
  - Milvus ベンチマーク
  - zilliz
  - zilliz cloud
  - クラウド
  - BoostRanker
  - javaV230
displayed_sidebar: javaSidebar

---

import Admonition from '@theme/Admonition';

# BoostRanker

BoostRanker は、**[Function](./Function-Function)** クラスを継承し、追加のパラメーターを提供します。

```java
public class BoostRanker extends CreateCollectionReq.Function
```

## リクエスト構文\{#request-syntax}

```java
BoostRanker.builder()
    .name(String name)
    .description(String description)
    .inputFieldNames(List<String> inputFieldNames)
    .params(Map<String, String> params)
    .filter(String filter)
    .weight(Float weight)
    .randomScoreSeed(Long randomScoreSeed)
    .randomScoreField(String randomScoreField)
    .build()
```

**ビルダーメソッド：**

- `name(String name)`

    関数の名前です。この識別子は、クエリおよびコレクション内で関数を参照するために使用されます。

- `description(String description)`

    関数の目的についての簡単な説明です。ドキュメント作成や大規模なプロジェクトでの明確化に役立つ場合があり、デフォルトは空の文字列です。

- `inputFieldNames(List<String> inputFieldNames)`

    ベクトル表現への変換が必要な生データを含むフィールドの名前です。`FunctionType.RERANK` を使用する関数では、このパラメーターは 1つのフィールド名のみを受け付けます。

- `params(Map<String, String> params)`

    関数のプロパティを設定するキーと値のペアのセットです。

- `filter(String filter)`

    検索結果のエンティティの中から一致するエンティティを特定するために使用されるフィルター式です。[Filtering Explained](https://milvus.io/docs/boolean.md) に記載されている任意の有効な基本フィルター式を使用できます。

    <Admonition type="info" icon="📘" title="Notes">

    `==`、`>`、`<` などの基本演算子のみを使用してください。`text_match` や `phrase_match` などの高度な演算子を使用すると、検索パフォーマンスが低下します。

    </Admonition>

- `weight(Float weight)`

    元の検索結果内の一致するエンティティのスコアに乗算される重みです。

    値は浮動小数点数である必要があります。

    - 一致するエンティティの重要度を強調するには、スコアが大きくなる値に設定します。

    - 一致するエンティティの順位を下げるには、スコアが小さくなる値をこのパラメーターに割り当てます。

- `randomScoreSeed(Long randomScoreSeed)`

    `randomScoreField(String randomScoreField)` と連携して、`0` から `1` の間の値をランダムに生成するランダム関数です。

    擬似乱数生成器（PRNG）を開始するための初期値を指定する必要があります。

- `randomScoreField(String randomScoreField)`

    `randomScoreSeed(Long randomScoreSeed)` と連携して、`0` から `1` の間の値をランダムに生成するランダム関数です。

    乱数を生成する際のランダム要素として値が使用されるフィールドの名前を指定する必要があります。一意の値を持つフィールドで十分です。

**戻り値の型：**

*BoostRanker*

**戻り値：**

BoostRanker インスタンスです。

## 例\{#example}

```java
import io.milvus.v2.service.collection.request.CreateCollectionReq.Function;
import io.milvus.v2.service.vector.request.ranker.BoostRanker;
import io.milvus.common.clientenum.FunctionType;
import java.util.Collections;
import java.util.Map;

// use the ModelRanker class
BoostRanker boost = BoostRanker.builder()
    .name("xxx_boost")
    .description("boost on xxx")
    .filter("xxx == 2")
    .weight(0.5f)
    .randomScoreSeed(123L)
    .randomScoreField("id")
    .build();

// Instead, you can use the Function class as well
Function boostFunc = Function.builder()
    .functionType(FunctionType.RERANK)
    .name("xxx_boost")
    .description("boost on xxx")
    .param("reranker", "boost")
    .param("filter", "xxx == 2")
    .param("weight", "0.5")
    .param("random_score", "{\"seed\": 123, \"field\": \"id\"}")
    .build();
```
