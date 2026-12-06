---
title: "RRFRerank | Rust"
slug: /rust/rust/Function-RRFRerank
sidebar_label: "RRFRerank"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "複数のサブ検索の結果を統合するために hybrid_search で使用される Reciprocal-rank-fusion（RRF）リランキング設定です。Function に deref するため、すべての `Function` メンバーを使用できます。 | Rust"
type: origin
token: shared-Function-RRFRerank
displayed_sidebar: rustSidebar

---

# RRFRerank

複数のサブ検索の結果を統合するために [hybrid_search](./Vector-hybrid_search) で使用される Reciprocal-rank-fusion（RRF）リランキング設定です。[Function](./Function-Function) に deref するため、すべての `Function` メンバーを使用できます。

```rust
pub struct RRFRerank
```

**メソッド:**

<NextChannel action="exclude">

- `new()` - SDK のデフォルト値（`k = 60` の RRF リランカー）で初期化された値を作成します。
- `k(value)` - `k` パラメーターを設定し、更新された値を返します。
- `function(value)` / `set_function(value)` / `get_function()` - 基になる関数を設定または返します。

</NextChannel>

<NextChannel action="include">

- `new()`

    SDK のデフォルト値（`k = 60` の RRF リランカー）で初期化された値を作成します。

- `k(value)`

    `k` パラメーターを設定し、更新された値を返します。

- `function(value)` / `set_function(value)` / `get_function()`

    基になる関数を設定または返します。

</NextChannel>

## 例\{#example}

```rust
let request = HybridSearchRequest::builder()
    .collection_name("books")
    .sub_requests(vec![
        SubSearchRequest::builder()
            .vector_field("embedding")
            .vectors(SearchVectors::Float(vec![vec![0.1, 0.2, 0.3, 0.4]]))
            .build()?,
    ])
    .rerank(RRFRerank::new().k(60))
    .limit(5)
    .build()?;
client.hybrid_search(request).await?;
```
