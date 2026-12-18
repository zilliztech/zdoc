---
title: "FunctionScore | Java"
slug: /java/java/FunctionScore-FunctionScore
sidebar_label: "FunctionScore"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "FunctionScore インスタンスは、リランカーとして使用する `Function` インスタンスのリストです。 | Java"
type: docx
token: QwsCdrceioo36Bxu2ricF15knUh
sidebar_position: 2
keywords: 
  - 異常検知
  - sentence transformers
  - レコメンダーシステム
  - 情報検索
  - zilliz
  - zilliz cloud
  - クラウド
  - FunctionScore
  - javaV230
displayed_sidebar: javaSidebar

---

# FunctionScore

`FunctionScore` インスタンスは、リランカーとして使用する `Function` インスタンスのリストです。

```java
io.milvus.v2.service.vector.request.FunctionScore
```

## コンストラクター\{#constructor}

このコンストラクターは、1つ以上のランカーで構成される新しい `FunctionScore` インスタンスを初期化します。

```java
FunctionScore.builder()
    .functions(List<CreateCollectionReq.Function> functions)
    .params(Map<String, String> params)
    .build()
```

**ビルダーメソッド：**

- `functions(List<CreateCollectionReq.Function> functions)`

    `Function` インスタンスのリストです。[Function](./Function-Function) を参照してください。ブースト形式のリランカーは、[BoostRanker](./Function-BoostRanker) として指定できます。

- `params(Map<String, String> params)`

    指定された関数が連携して動作する方法に関する追加パラメーターです。Boost Ranker の場合は、次のパラメーターを設定できます。

    - `boost_mode` (String)

        指定した重みが一致するエンティティのスコアにどのように影響するかを指定します。使用可能な値は次のとおりです。

        - `Multiple`

            重み付き値が、一致するエンティティの元のスコアに指定した重みを掛けた値に等しいことを示します。

            これがデフォルト値です。

        - `Sum`

            重み付き値が、一致するエンティティの元のスコアと指定した重みの合計に等しいことを示します。

    - `function_mode` (String)

        さまざまな Boost Ranker からの重み付き値がどのように処理されるかを指定します。使用可能な値は次のとおりです。

        - `Multiplify`

            一致するエンティティの最終スコアが、すべての Boost Ranker からの重み付き値の積に等しいことを示します。

            これがデフォルト値です。

        - `Sum`

            一致するエンティティの最終スコアが、すべての Boost Ranker からの重み付き値の合計に等しいことを示します。

**戻り値の型：**

*FunctionScore*

**戻り値：**

**FunctionScore** インスタンスです。

## 例\{#example}

```java
import io.milvus.common.clientenum.FunctionType;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.vector.request.FunctionScore;
import io.milvus.v2.service.vector.request.SearchReq;
import io.milvus.v2.service.vector.request.data.FloatVec;
import java.util.Collections;

CreateCollectionReq.Function ranker = CreateCollectionReq.Function.builder()
        .functionType(FunctionType.RERANK)
        .name("boost")
        .param("reranker", "boost")
        .param("weight", "0.5")
        .build();

SearchReq searchReq = SearchReq.builder()
        .collectionName("my_collection")
        .data(Collections.singletonList(new FloatVec(new float[]{0.1f, 0.2f, 0.3f, 0.4f, 0.5f})))
        .functionScore(FunctionScore.builder()
                .addFunction(ranker)
                .build())
        .build();
```
