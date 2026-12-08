---
title: "MetricType | C++"
slug: /cpp/cpp/Management-MetricType
sidebar_label: "MetricType"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この列挙型は、ベクトルの比較に使用する距離メトリックを指定します。インデックス作成時は `MetricType` の値を `IndexDesc` に渡し、検索実行時は検索リクエストの引数に渡します。有効な選択肢はベクトルフィールドのデータ型によって異なります。 | C++"
type: docx
token: Fh1mdjyzRo7LanxIvHqcF9ihnLb
sidebar_position: 19
keywords: 
  - Faiss
  - 動画検索
  - AI ハルシネーション
  - AI エージェント
  - zilliz
  - zilliz cloud
  - クラウド
  - MetricType
  - cppv30
displayed_sidebar: cppSidebar

---

# MetricType

この列挙型は、ベクトルの比較に使用する距離メトリックを指定します。インデックス作成時は `MetricType` の値を `IndexDesc` に渡し、検索実行時は検索リクエストの引数に渡します。有効な選択肢はベクトルフィールドのデータ型によって異なります。

```cpp
enum class MetricType {
    INVALID = 0,   // synonym: DEFAULT
    DEFAULT = 0,
    L2 = 1,
    IP = 2,
    COSINE = 3,
    HAMMING = 101,
    JACCARD = 102,
    MHJACCARD = 103,
    BM25 = 201,
    MAX_SIM_COSINE = 301,
    MAX_SIM_IP = 302,
    MAX_SIM_L2 = 303,
    MAX_SIM_JACCARD = 401,
    MAX_SIM_HAMMING = 402,
};
```

**定数：**

*密な浮動小数点ベクトル（`FLOAT_VECTOR`、`FLOAT16_VECTOR`、`BFLOAT16_VECTOR`、`INT8_VECTOR`）：*

- **L2** (1)

    ユークリッド距離です。値が小さいほど類似度が高くなります。ベクトルが正規化されていない場合に使用します。

- **IP** (2)

    内積（ドット積）です。値が大きいほど類似度が高くなります。事前に正規化済み（単位長）のベクトルに使用します。その場合、数値上はコサイン類似度と等価です。

- **COSINE** (3)

    コサイン類似度（範囲 −1〜1）です。値が大きいほど類似度が高くなります。ベクトルが正規化されていない可能性がある場合は、Milvus が内部で正規化するため、`IP` よりも推奨されます。

*バイナリベクトル（`BINARY_VECTOR`）：*

- **HAMMING** (101)

    2 つのベクトル間で異なるビット位置の数（XOR のポップカウント）です。値が小さいほど類似度が高くなります。

- **JACCARD** (102)

    Jaccard 距離です。2 つのベクトルのうち一方のみでビットがセットされているビット位置の割合です。値が小さいほど類似度が高くなります。スパースな集合メンバーシップベクトルに推奨されます。

- **MHJACCARD** (103)

    バイナリベクトル用の修正ハミング–Jaccard ハイブリッド距離です。

*スパースベクトル（`SPARSE_FLOAT_VECTOR`）：*

- **BM25** (201)

    全文検索用の BM25 関連性スコアです。BM25 組み込み関数で生成されたスパースベクトルにのみ有効です。スコアが大きいほど関連性が高くなります。

*構造体フィールド（マルチベクトル — `STRUCT`）：*

- **MAX_SIM_COSINE** (301)

    構造体フィールド内のすべてのサブベクトルにわたるコサイン類似度の最大値です。

- **MAX_SIM_IP** (302)

    構造体フィールド内のすべてのサブベクトルにわたる内積の最大値です。

- **MAX_SIM_L2** (303)

    構造体フィールド内のすべてのサブベクトルにわたる L2 距離の最小値（L2 類似度の最大値）です。

- **MAX_SIM_JACCARD** (401)

    構造体フィールド内のバイナリサブベクトルにわたる Jaccard 類似度の最大値です。

- **MAX_SIM_HAMMING** (402)

    構造体フィールド内のバイナリサブベクトルにわたるハミング類似度の最大値です。

*特殊：*

- **INVALID** (0)

    明示的に設定されていません。サーバーはフィールドのデータ型に基づいてメトリックタイプを自動的に決定します。スカラーフィールドのインデックスには必要ありません。

- **DEFAULT** (0)

    `INVALID` のシノニムです。サーバーはフィールドのデータ型に基づいてメトリックタイプを自動的に決定します。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
#include <milvus/MilvusClientV2.h>
#include <milvus/types/MetricType.h>
using namespace milvus;

auto client = MilvusClientV2::Create();
client->Connect(ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));

// Float vector: cosine similarity (recommended for unnormalized embeddings)
IndexParam idx_float("vec", "vec_idx", IndexType::HNSW, MetricType::COSINE);
idx_float.AddExtraParam("M", "16");
idx_float.AddExtraParam("efConstruction", "200");

// Binary vector: Hamming distance
IndexParam idx_bin("bin_vec", "bin_idx", IndexType::BIN_FLAT, MetricType::HAMMING);

// Sparse vector: BM25 for full-text search
IndexParam idx_sparse("sparse_vec", "sparse_idx",
                     IndexType::SPARSE_INVERTED_INDEX, MetricType::BM25);

client->CreateIndex(
    CreateIndexRequest()
        .WithCollectionName("my_collection")
        .WithSync(true)
        .AddIndexParam(std::move(idx_float))
        .AddIndexParam(std::move(idx_bin))
        .AddIndexParam(std::move(idx_sparse)));
```
