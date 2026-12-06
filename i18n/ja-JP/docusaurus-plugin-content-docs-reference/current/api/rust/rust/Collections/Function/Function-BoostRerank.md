---
title: "BoostRerank | Rust"
slug: /rust/rust/Function-BoostRerank
sidebar_label: "BoostRerank"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "フィルター条件を満たす一致をブーストするリランカーです。`BoostRerank::new()` で構築し、search の `rerank(...)` に渡す FunctionScore に追加します。Function に deref するため、すべての `Function` メンバーを使用できます。 | Rust"
type: origin
token: shared-Function-BoostRerank
displayed_sidebar: rustSidebar

---

# BoostRerank

フィルター条件を満たす一致をブーストするリランカーです。`BoostRerank::new()` で構築し、[search](./Vector-search) の `rerank(...)` に渡す [FunctionScore](./Vector-FunctionScore) に追加します。[Function](./Function-Function) に deref するため、すべての `Function` メンバーを使用できます。

```rust
pub struct BoostRerank
```

**メソッド:**

<NextChannel action="exclude">

- `new()` - SDK のデフォルト値で初期化された値を作成します。
- `name(value)` - 名前を設定し、更新された値を返します。
- `filter(value)` - ブースト対象の一致が満たす必要があるフィルター式を設定します。
- `weight(value)` - 一致するヒットに適用するブーストの重みを設定します。
- `random_score_field(value)` - ランダム化されたスコアに使用するフィールドを設定します。
- `random_score_seed(value)` - ランダム化されたスコアのシードを設定します。
- `function(value)` / `set_function(value)` / `get_function()` - 基になる関数を設定または返します。

</NextChannel>

<NextChannel action="include">

- `new()`

    SDK のデフォルト値で初期化された値を作成します。

- `name(value)`

    名前を設定し、更新された値を返します。

- `filter(value)`

    ブースト対象の一致が満たす必要があるフィルター式を設定します。

- `weight(value)`

    一致するヒットに適用するブーストの重みを設定します。

- `random_score_field(value)`

    ランダム化されたスコアに使用するフィールドを設定します。

- `random_score_seed(value)`

    ランダム化されたスコアのシードを設定します。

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
            BoostRerank::new().filter("year > 1900").weight(2.0),
        ),
    )
    .limit(5)
    .build()?;
client.search(request).await?;
```
