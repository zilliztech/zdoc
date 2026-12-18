---
title: "WeightedRanker | Java"
slug: /java/java/Function-WeightedRanker
sidebar_label: "WeightedRanker"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "WeightedRanker インスタンスは、複数の検索パスの重み付きスコアを平均することで結果を再スコアリングするリランク関数であり、追加のパラメーターで Function クラスを拡張します。 | Java"
type: docx
token: WNqcdscscoj64pxr24jcITJKnLb
sidebar_position: 46
keywords: 
  - Milvus オープンソース
  - Milvus の仕組み
  - Zilliz ベクトルデータベース
  - Zilliz データベース
  - zilliz
  - zilliz cloud
  - クラウド
  - WeightedRanker
  - javaV230
displayed_sidebar: javaSidebar

---

# WeightedRanker

**WeightedRanker** クラスは **[Function](./Function-Function)** クラスを継承し、追加のパラメーターを提供します。

```java
public class WeightedRanker extends CreateCollectionReq.Function
```

## リクエスト構文\{#request-syntax}

**注記：** `WeightedRanker(List<Float> weights)` コンストラクターは非推奨です。代わりに `WeightedRanker.builder().weights(List<Float> weights)` を使用してください。

```java
WeightedRanker.builder()
    .name(String name)
    .description(String description)
    .functionType(FunctionType functionType)
    .params(Map<String, String> params)
    .weights(List<Float> weights)
    .build()
```

**ビルダーメソッド：**

- `name(String name)`

    関数の名前です。この識別子は、クエリおよびコレクション内で関数を参照するために使用されます。

- `description(String description)`

    関数の目的についての簡単な説明です。ドキュメント作成や大規模なプロジェクトでの明確化に役立つ場合があり、デフォルトは空の文字列です。

- `params(Map<String, String> params)`

    関数のプロパティを設定するキーと値のペアのセットです。

- `weights(List<Float> weights)`

    各検索パスに対応する重みの配列です。配列内の各値は `0` から `1` の範囲です。

**戻り値の型：**

*WeightedRanker*

**戻り値：**

重み付きランカーのインスタンスです。

## 例\{#example}

```java
import io.milvus.v2.service.collection.request.CreateCollectionReq.Function;
import io.milvus.v2.service.vector.request.ranker.WeightedRanker;
import io.milvus.common.clientenum.FunctionType;
import java.util.Arrays;
import java.util.Collections;

// use the WeightedRanker class
WeightedRanker.builder()
    .weights(Arrays.asList(0.4f, 0.6f))
    .build();

// Instead, you can use the Function class as well
CreateCollectionReq.Function rr = CreateCollectionReq.Function.builder()
    .functionType(FunctionType.RERANK)
    .param("strategy", "weighted")
    .param("params", "{\"weights\": [0.4, 0.6]}")
    .build();
```
