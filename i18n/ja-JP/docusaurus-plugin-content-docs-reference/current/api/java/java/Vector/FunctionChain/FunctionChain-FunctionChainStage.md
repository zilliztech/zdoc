---
title: "FunctionChainStage | Java"
slug: /java/java/FunctionChain-FunctionChainStage
sidebar_label: "FunctionChainStage"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "FunctionChainStage インスタンスは、ファンクションチェーンが実行される実行ステージを指定します。数値は gRPC の `FunctionChainStage` メッセージと一致します。 | Java"
type: docx
token: E1GAdX9woo39BTxEwfocb6fVnCb
sidebar_position: 5
keywords: 
  - ベクトル埋め込み
  - ベクトルストア
  - オープンソースのベクトルデータベース
  - ベクトルインデックス
  - zilliz
  - zilliz cloud
  - クラウド
  - FunctionChainStage
  - javaV230
displayed_sidebar: javaSidebar

---

# FunctionChainStage

この列挙型は、ファンクションチェーンが実行される実行ステージを指定します。数値は gRPC の `FunctionChainStage` メッセージと一致します。

```java
io.milvus.v2.service.vector.request.FunctionChainStage
```

**定数:**

- **UNSPECIFIED**

    設定されていないステージです。

- **INGESTION**

    データの取り込み中に実行されます。

- **PRE_PROCESS**

    検索の前に実行されます。

- **L0_RERANK**

    検索結果に適用される最初のリランクステージです。

- **L1_RERANK**

    検索結果に適用される 2 番目のリランクステージです。

- **L2_RERANK**

    検索結果に適用される 3 番目のリランクステージです。

## 例\{#example}

```java
import io.milvus.v2.service.vector.request.FunctionChain;
import io.milvus.v2.service.vector.request.FunctionChainStage;

// Build a FunctionChain with a rerank stage
FunctionChain chain = FunctionChain.builder()
        .stage(FunctionChainStage.L2_RERANK)
        .name("fresh_popular_rerank")
        .build();
```

{/* category: Vector; action: CREATE; addedSince: v3.0.x */}
