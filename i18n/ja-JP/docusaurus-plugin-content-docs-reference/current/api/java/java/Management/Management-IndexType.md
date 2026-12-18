---
title: "IndexType | Java"
slug: /java/java/Management-IndexType
sidebar_label: "IndexType"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "IndexType のインスタンスは列挙定数です。この列挙型は、以下の定数を提供します。 | Java"
type: docx
token: Zh6adGbCBoqXsPxnvGXcfrMwnhc
sidebar_position: 11
keywords: 
  - 異常検知
  - sentence transformers
  - レコメンダーシステム
  - 情報検索
  - zilliz
  - zilliz cloud
  - クラウド
  - IndexType
  - javaV230
displayed_sidebar: javaSidebar

---

# IndexType

この列挙型は、コレクションフィールドのインデックスタイプを提供します。

```java
public enum IndexType
```

**定数：**

- **None**

    インデックスタイプは設定されていません。

- **FLAT**

    正確な距離を計算する総当たりインデックスです。float ベクトルにのみ適用されます。

- **IVF_FLAT**

    ベクトルをクラスターに分割する転置ファイルインデックスです。float ベクトルにのみ適用されます。

- **IVF_SQ8**

    スカラー量子化されたベクトルを格納する IVF インデックスです。float ベクトルにのみ適用されます。

- **IVF_PQ**

    積量子化されたベクトルを格納する IVF インデックスです。float ベクトルにのみ適用されます。

- **HNSW**

    Hierarchical Navigable Small World アルゴリズムを使用するグラフベースのインデックスです。float ベクトルにのみ適用されます。

- **HNSW_SQ**

    スカラー量子化されたベクトルを格納する HNSW インデックスです。float ベクトルにのみ適用されます。

- **HNSW_PQ**

    積量子化されたベクトルを格納する HNSW インデックスです。float ベクトルにのみ適用されます。

- **HNSW_PRQ**

    積量子化ルーティングと生データのリファインメントを備えた HNSW インデックスです。float ベクトルにのみ適用されます。

- **DISKANN**

    大規模データ向けに設計されたディスクベースのインデックスです。float ベクトルにのみ適用されます。

- **AUTOINDEX**

    Milvus によって自動的に選択されるインデックスタイプです。

- **SCANN**

    効率的な近似検索用のクラスターベースのインデックスです。float ベクトルにのみ適用されます。

- **IVF_RABITQ**

    残差適応型ビット量子化を使用する IVF インデックスです。密な float ベクトルにのみ適用されます。

- **AISAQ**

    加算量子化を使用する近似転置インデックスです。密な float ベクトルにのみ適用されます。

- **GPU_IVF_FLAT**

    GPU で高速化された IVF-FLAT インデックスです。GPU インデックス上の float ベクトルにのみ適用されます。

- **GPU_IVF_PQ**

    GPU で高速化された IVF-PQ インデックスです。GPU インデックス上の float ベクトルにのみ適用されます。

- **GPU_BRUTE_FORCE**

    GPU で高速化された総当たりインデックスです。GPU インデックス上の float ベクトルにのみ適用されます。

- **GPU_CAGRA**

    CAGRA に基づく GPU で高速化されたグラフインデックスです。GPU インデックス上の float ベクトルにのみ適用されます。

- **BIN_FLAT**

    バイナリベクトル用の総当たりインデックスです。バイナリベクトルにのみ適用されます。

- **BIN_IVF_FLAT**

    バイナリベクトル用の転置ファイルインデックスです。バイナリベクトルにのみ適用されます。

- **MINHASH_LSH**

    バイナリベクトル用の MinHash ベースの LSH インデックスです。バイナリベクトルにのみ適用されます。

- **TRIE ("Trie")**

    VarChar フィールド用の Trie インデックスです。VarChar フィールドにのみ適用されます。

- **NGRAM**

    VarChar フィールドと JSON フィールドの `json_path` 用の n-gram インデックスです。

- **RTREE**

    ジオメトリフィールド用の R-tree インデックスです。ジオメトリフィールドにのみ適用されます。

- **STL_SORT**

    数値フィールド用のソートベースのインデックスです。数値スカラーフィールドにのみ適用されます。

- **INVERTED**

    スカラーフィールドと JSON フィールドの `json_path` 用の転置インデックスです。

- **BITMAP**

    `JSON`、`FLOAT`、`DOUBLE` フィールドを除くスカラーフィールド用のビットマップインデックスです。

- **SPARSE_INVERTED_INDEX**

    スパースベクトル用の転置インデックスです。スパースベクトルにのみ適用されます。

- **SPARSE_WAND**

    WAND アルゴリズムを使用するスパースベクトルインデックスです。Milvus 2.5.4 以降では、転置インデックスで `INVERTED_INDEX_ALGO="DAAT_WAND"` を使用することを推奨します。この値は互換性のために引き続き利用できます。

- **FMINDEX**

    VarChar フィールド用の正確なバイトレベルの部分文字列インデックスです。候補の再確認なしで、前方一致、中間一致、または後方一致によるアンカー付き `LIKE` クエリを処理します。VarChar フィールドにのみ適用されます。

## 例\{#example}

```java
import io.milvus.v2.common.IndexParam;

IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .indexType(IndexParam.IndexType.AUTOINDEX)
        .metricType(IndexParam.MetricType.COSINE)
        .build();
```
