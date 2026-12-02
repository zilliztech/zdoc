---
title: "MetricType | Rust"
slug: /rust/rust/Management-MetricType
sidebar_label: "MetricType"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この列挙型は、ベクトルインデックスと検索で使用される距離または類似度メトリックを指定します。インデックスを構築するときは `MetricType` の値を `IndexParam` に、検索時は検索リクエストに渡します。有効な選択肢は、ベクトルフィールドのデータ型によって異なります。 | Rust"
type: origin
token: shared-Management-MetricType
displayed_sidebar: rustSidebar

---

# MetricType

この列挙型は、ベクトルインデックスと検索で使用される距離または類似度メトリックを指定します。インデックスを構築するときは `MetricType` の値を `IndexParam` に、検索時は検索リクエストに渡します。有効な選択肢は、ベクトルフィールドのデータ型によって異なります。

```rust
pub enum MetricType {
    Default,
    L2,
    Ip,
    Cosine,
    Hamming,
    Jaccard,
    MhJaccard,
    Bm25,
    MaxSimCosine,
    MaxSimIp,
    MaxSimL2,
    MaxSimJaccard,
    MaxSimHamming,
}
```

**定数：**

- **Default**

    Milvus サーバーがメトリクスタイプを決定できるようにします。これがデフォルトです。

- **L2**

    ユークリッド距離です。Milvus は二乗値 `sum((a_i - b_i)^2)` を返します。小さいほど類似度が高くなります。

- **Ip**

    内積 `sum(a_i * b_i)` です。大きいほど類似度が高くなります。

- **Cosine**

    コサイン類似度 `cos(a, b)` です。大きいほど類似度が高くなります。

- **Hamming**

    ハミング距離です。2つのバイナリベクトルが異なる位置の数です。小さいほど類似度が高くなります。

- **Jaccard**

    ジャッカード距離 `1 - |A ∩ B| / |A ∪ B|` です。小さいほど類似度が高くなります。

- **MhJaccard**

    バイナリ MinHash 署名に対する MinHash ジャッカード距離 `1 - estimated similarity` です。小さいほど類似度が高くなります。

- **Bm25**

    スパースベクトルに対する全文検索の BM25 関連度スコアです。

- **MaxSimCosine**

    MaxSim Cosine です。array-of-structs ベクトルフィールドに格納された埋め込みリストの検索に使用します。

- **MaxSimIp**

    MaxSim Inner Product です。array-of-structs ベクトルフィールドに格納された埋め込みリストの検索に使用します。

- **MaxSimL2**

    MaxSim L2 です。array-of-structs ベクトルフィールドに格納された埋め込みリストの検索に使用します。

- **MaxSimJaccard**

    MaxSim Jaccard です。array-of-structs ベクトルフィールドに格納された埋め込みリストの検索に使用します。

- **MaxSimHamming**

    MaxSim Hamming です。array-of-structs ベクトルフィールドに格納された埋め込みリストの検索に使用します。

## 例\{#example}

```rust
let index = IndexParam::new()
    .field_name("embedding")
    .index_type(IndexType::Hnsw)
    .metric_type(MetricType::Cosine)
    .extra_params(HashMap::from([("M".to_owned(), "16".to_owned())]));
```
