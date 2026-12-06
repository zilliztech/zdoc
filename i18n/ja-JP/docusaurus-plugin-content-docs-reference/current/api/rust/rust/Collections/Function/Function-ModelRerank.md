---
title: "ModelRerank | Rust"
slug: /rust/rust/Function-ModelRerank
sidebar_label: "ModelRerank"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "設定済みのモデルを基盤とするリランカーです。`ModelRerank::new()` で構築し、search の `rerank(...)` に渡す FunctionScore に追加します。Function にデリファレンスされるため、すべての `Function` メンバーを使用できます。 | Rust"
type: origin
token: shared-Function-ModelRerank
displayed_sidebar: rustSidebar

---

# ModelRerank

設定済みのモデルを基盤とするリランカーです。`ModelRerank::new()` で構築し、[search](./Vector-search) の `rerank(...)` に渡す [FunctionScore](./Vector-FunctionScore) に追加します。[Function](./Function-Function) にデリファレンスされるため、すべての `Function` メンバーを使用できます。

```rust
pub struct ModelRerank
```

**メソッド:**

<NextChannel action="exclude">

- `new()` - SDK のデフォルト値で初期化した値を作成します。
- `name(value)` - 名前を設定し、更新された値を返します。
- `provider(value)` - モデルプロバイダーを設定し、更新された値を返します。
- `queries(value)` - クエリを設定し、更新された値を返します。
- `endpoint(value)` - モデルエンドポイントを設定し、更新された値を返します。
- `max_client_batch_size(value)` - クライアントの最大バッチサイズを設定し、更新された値を返します。
- `function(value)` / `set_function(value)` / `get_function()` - 基になる関数を設定または返します。

</NextChannel>

<NextChannel action="include">

- `new()`

    SDK のデフォルト値で初期化した値を作成します。

- `name(value)`

    名前を設定し、更新された値を返します。

- `provider(value)`

    モデルプロバイダーを設定し、更新された値を返します。

- `queries(value)`

    クエリを設定し、更新された値を返します。

- `endpoint(value)`

    モデルエンドポイントを設定し、更新された値を返します。

- `max_client_batch_size(value)`

    クライアントの最大バッチサイズを設定し、更新された値を返します。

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
            ModelRerank::new()
                .provider("tei")
                .endpoint("http://localhost:8080")
                .max_client_batch_size(16),
        ),
    )
    .limit(5)
    .build()?;
client.search(request).await?;
```
