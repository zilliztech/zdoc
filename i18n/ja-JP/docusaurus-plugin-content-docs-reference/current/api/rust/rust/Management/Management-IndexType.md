---
title: "IndexType | Rust"
slug: /rust/rust/Management-IndexType
sidebar_label: "IndexType"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この列挙型は、インデックスアルゴリズムを選択します。`CreateIndexRequest` を呼び出すときは `IndexType` の値を `IndexParam` に、レスポンスでは `IndexDesc` に渡します。有効な選択肢は、フィールドのデータ型によって異なります。 | Rust"
type: origin
token: shared-Management-IndexType
displayed_sidebar: rustSidebar

---

# IndexType

この列挙型は、インデックスアルゴリズムを選択します。`CreateIndexRequest` を呼び出すときは `IndexType` の値を `IndexParam` に、レスポンスでは `IndexDesc` に渡します。有効な選択肢は、フィールドのデータ型によって異なります。

```rust
pub enum IndexType {
    Invalid,
    Flat,
    IvfFlat,
    IvfSq8,
    IvfPq,
    Hnsw,
    HnswSq,
    HnswPq,
    HnswPrq,
    DiskAnn,
    AutoIndex,
    Scann,
    IvfRabitq,
    Aisaq,
    GpuIvfFlat,
    GpuIvfPq,
    GpuBruteForce,
    GpuCagra,
    BinFlat,
    BinIvfFlat,
    MinhashLsh,
    Trie,
    Ngram,
    Rtree,
    StlSort,
    Inverted,
    Bitmap,
    SparseInvertedIndex,
    SparseWand,
}
```

**定数：**

- **Invalid**

    未指定または無効なインデックスタイプです。これがデフォルトです。

- **Flat**

    総当たりによる完全検索です。インデックス構造は構築されません。

- **IvfFlat**

    各クラスターにベクトルをフラットに格納する転置ファイルインデックスです。

- **IvfSq8**

    スカラー量子化されたベクトルを格納する IVF インデックスです。

- **IvfPq**

    積量子化されたベクトルを格納する IVF インデックスです。

- **Hnsw**

    ANN 検索向けの階層型ナビゲーション可能スモールワールドグラフインデックスです。

- **HnswSq**

    スカラー量子化されたベクトルを格納する HNSW インデックスです。

- **HnswPq**

    積量子化されたベクトルを格納する HNSW インデックスです。

- **HnswPrq**

    積残差量子化（PQ + RQ）を使用する HNSW インデックスです。

- **DiskAnn**

    グラフの大部分をディスク上に保持するディスクベースの ANN インデックスです。

- **AutoIndex**

    サーバーが適切なインデックスを自動的に選択できるようにします。

- **Scann**

    再ランキングを伴う異方性ベクトル量子化を使用する Scan インデックスです。

- **IvfRabitq**

    範囲近似二値量子化を使用する IVF インデックスです。

- **Aisaq**

    ディスク上の高再現率 ANN 検索向けの適応型インデックスです。

- **GpuIvfFlat**

    GPU で高速化された IVF フラットインデックスです。

- **GpuIvfPq**

    GPU で高速化された IVF 積量子化インデックスです。

- **GpuBruteForce**

    GPU による総当たりの完全検索です。

- **GpuCagra**

    GPU で高速化された CAGRA グラフインデックスです。

- **BinFlat**

    バイナリベクトル用の完全検索インデックスです。

- **BinIvfFlat**

    バイナリベクトル用の IVF インデックスです。

- **MinhashLsh**

    集合類似性検索用の MinHash LSH インデックスです。

- **Trie**

    文字列のフィルタリングに使用する Trie インデックスです。

- **Ngram**

    文字列のマッチングに使用する N-gram インデックスです。

- **Rtree**

    空間クエリに使用する R-tree インデックスです。

- **StlSort**

    スカラー値のソート済みリストインデックスです。

- **Inverted**

    効率的なフィルタリングのための、スカラー値に対する転置インデックスです。

- **Bitmap**

    効率的なフィルタリングのための、スカラー値に対するビットマップインデックスです。

- **SparseInvertedIndex**

    スパースベクトル次元に対する転置インデックスです。

- **SparseWand**

    スパースベクトルのランキング用の Sparse-WAND インデックスです。Milvus 2.5.4 で非推奨になりました。代わりに `SparseInvertedIndex` で `inverted_index_algo: DAAT_WAND` を使用してください。

## 例\{#example}

```rust
let index = IndexParam::new()
    .field_name("embedding")
    .index_type(IndexType::Hnsw)
    .metric_type(MetricType::Cosine)
    .extra_params(HashMap::from([("M".to_owned(), "16".to_owned())]));
```
