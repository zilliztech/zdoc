---
title: "WeightedRerank | Rust"
slug: /rust/rust/Function-WeightedRerank
sidebar_label: "WeightedRerank"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "複数のサブ検索の結果を統合するために hybrid_search が使用する、重み付きスコアによる再ランキング設定です。Function へ Deref されるため、`Function` のすべてのメンバーを使用できます。 | Rust"
type: origin
token: shared-Function-WeightedRerank
displayed_sidebar: rustSidebar

---

# WeightedRerank

WeightedRerank は、[hybrid_search](./Vector-hybrid_search) が複数のサブ検索の結果を統合するために使用する、重み付きスコアによる再ランキング設定です。[Function](./Function-Function) へ Deref されるため、`Function` のすべてのメンバーを使用できます。

```rust
pub struct WeightedRerank
```

**メソッド:**

- `new()` - SDK のデフォルト値（重みが空の重み付き再ランカー）で初期化された値を作成します。
- `weights(value)` - サブリクエストごとの重みを設定し、更新された値を返します。
- `function(value)` / `set_function(value)` / `get_function()` - 基になる関数を設定または返します。

## 例\{#example}

```rust
let request = HybridSearchRequest::builder()
    .collection_name("books")
    .sub_requests(vec![
        SubSearchRequest::builder()
            .vector_field("embedding")
            .vectors(SearchVectors::Float(vec![vec![0.1, 0.2, 0.3, 0.4]]))
            .build()?,
        SubSearchRequest::builder()
            .vector_field("sparse_vector")
            .vectors(SearchVectors::SparseFloat(vec![]))
            .build()?,
    ])
    .rerank(WeightedRerank::new().weights(vec![0.5, 0.5]))
    .limit(5)
    .build()?;
client.hybrid_search(request).await?;
```
