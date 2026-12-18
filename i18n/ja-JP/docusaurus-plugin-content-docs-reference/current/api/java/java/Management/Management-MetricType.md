---
title: "MetricType | Java"
slug: /java/java/Management-MetricType
sidebar_label: "MetricType"
beta: false
added_since: v2.3.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "MetricType インスタンスは列挙定数です。この列挙型は、以下の定数を提供します。 | Java"
type: docx
token: GEcrdVWnboOetOx08RrcRHVhn3g
sidebar_position: 14
keywords: 
  - マルチモーダル検索
  - ベクトル検索アルゴリズム
  - 質問応答システム
  - llm-as-a-judge
  - zilliz
  - zilliz cloud
  - クラウド
  - MetricType
  - javaV230
displayed_sidebar: javaSidebar

---

# MetricType

この列挙型は、ベクトル類似度測定に使用するメトリクスタイプを提供します。

```java
public enum MetricType
```

**定数：**

- **INVALID**

    無効なメトリクスタイプです。

- **L2**

    ユークリッド距離です。浮動小数点ベクトルにのみ適用されます。

- **IP**

    内積です。浮動小数点ベクトルにのみ適用されます。

- **COSINE**

    コサイン類似度です。浮動小数点ベクトルにのみ適用されます。

- **HAMMING**

    ハミング距離です。バイナリベクトルにのみ適用されます。

- **JACCARD**

    Jaccard 距離です。バイナリベクトルにのみ適用されます。

- **MHJACCARD**

    修正ハミング-Jaccard 距離です。バイナリベクトルにのみ適用されます。

- **BM25**

    スパースベクトル用の BM25 スコアです。BM25 関数から生成されたスパースベクトルフィールドに適用されます。

- **MAX_SIM**

    `MAX_SIM_COSINE` と等しい最大類似度です。Struct 要素内のベクトルにのみ適用されます。

- **MAX_SIM_COSINE**

    構造体フィールド内のベクトルに対するコサイン類似度の最大値です。

- **MAX_SIM_IP**

    構造体フィールド内のベクトルに対する内積類似度の最大値です。

- **MAX_SIM_L2**

    構造体フィールド内のベクトルに対するユークリッド距離に基づく類似度の最大値です。

- **MAX_SIM_JACCARD**

    構造体フィールド内のバイナリベクトルに対する Jaccard 類似度の最大値です。

- **MAX_SIM_HAMMING**

    構造体フィールド内のバイナリベクトルに対するハミング類似度の最大値です。

## 例\{#example}

```java
import io.milvus.v2.common.IndexParam;

IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
```
