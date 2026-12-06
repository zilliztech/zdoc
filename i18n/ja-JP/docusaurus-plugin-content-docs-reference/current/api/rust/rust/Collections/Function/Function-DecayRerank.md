---
title: "DecayRerank | Rust"
slug: /rust/rust/Function-DecayRerank
sidebar_label: "DecayRerank"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "距離に基づくスコア減衰を適用するリランカーです。`DecayRerank::new()` で構築し、search の `rerank(...)` に渡す FunctionScore に追加します。Function にデリファレンスされるため、すべての `Function` メンバーを使用できます。 | Rust"
type: origin
token: shared-Function-DecayRerank
displayed_sidebar: rustSidebar

---

# DecayRerank

距離に基づくスコア減衰を適用するリランカーです。`DecayRerank::new()` で構築し、[search](./Vector-search) の `rerank(...)` に渡す [FunctionScore](./Vector-FunctionScore) に追加します。[Function](./Function-Function) にデリファレンスされるため、すべての `Function` メンバーを使用できます。

```rust
pub struct DecayRerank
```

**メソッド:**

<NextChannel action="exclude">

- `new()` - SDK のデフォルト値で初期化した値を作成します。
- `name(value)` - 名前を設定し、更新された値を返します。
- `decay_function(value)` - 減衰関数を設定し、更新された値を返します。
- `origin(value)` - 起点を設定し、更新された値を返します。
- `offset(value)` - オフセットを設定し、更新された値を返します。
- `scale(value)` - スケールを設定し、更新された値を返します。
- `decay(value)` - 減衰係数を設定し、更新された値を返します。
- `function(value)` / `set_function(value)` / `get_function()` - 基になる関数を設定または返します。

</NextChannel>

<NextChannel action="include">

- `new()`

    SDK のデフォルト値で初期化した値を作成します。

- `name(value)`

    名前を設定し、更新された値を返します。

- `decay_function(value)`

    減衰関数を設定し、更新された値を返します。

- `origin(value)`

    起点を設定し、更新された値を返します。

- `offset(value)`

    オフセットを設定し、更新された値を返します。

- `scale(value)`

    スケールを設定し、更新された値を返します。

- `decay(value)`

    減衰係数を設定し、更新された値を返します。

- `function(value)` / `set_function(value)` / `get_function()`

    基になる関数を設定または返します。

</NextChannel>

## 例\{#example}

```rust
let request = SearchRequest::builder()
    .collection_name("books")
    .vector_field("embedding")
    .vectors(SearchVectors::Float(vec![vec![0.1, 0.2, 0.3, 0.4]]))
    .rerank(
        FunctionScore::new().add_function(
            DecayRerank::new()
                .decay_function("gauss")
                .origin(1900)
                .offset(50)
                .scale(10)
                .decay(0.1),
        ),
    )
    .limit(5)
    .build()?;
client.search(request).await?;
```
