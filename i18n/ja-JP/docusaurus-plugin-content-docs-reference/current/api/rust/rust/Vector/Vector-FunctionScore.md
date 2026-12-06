---
title: "FunctionScore | Rust"
slug: /rust/rust/Vector-FunctionScore
sidebar_label: "FunctionScore"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "**FunctionScore** インスタンスは、複数の **Function** インスタンスを設定可能な方法で組み合わせます。単一ベクトル検索のリランキング用の V2 リクエスト入力としても、応答ドメインオブジェクトとしても使用されます。 | Rust"
type: origin
token: shared-Vector-FunctionScore
displayed_sidebar: rustSidebar

---

# FunctionScore

**FunctionScore** インスタンスは、複数の **[Function](./Function-Function)** インスタンスを設定可能な方法で組み合わせます。単一ベクトル検索のリランキング用の V2 リクエスト入力としても、応答ドメインオブジェクトとしても使用されます。

```rust
pub struct FunctionScore
```

**パラメーター:**

- `functions: Vec<Function>`

    候補セットに適用されるリランキング関数です。単一ベクトル検索では、[BoostRerank](./Function-BoostRerank)、[DecayRerank](./Function-DecayRerank)、[ModelRerank](./Function-ModelRerank) などの関数ベースのランカーを 1 つ以上追加します。詳細は [Function](./Function-Function) を参照してください。

- `params: HashMap<String, serde_json::Value>`

    リランキング関数の組み合わせ設定です。

**メソッド:**

<NextChannel action="exclude">

- `new()` - SDK のデフォルト値で初期化された値を作成します。
- `functions(value)` / `set_functions(value)` / `get_functions()` - 関数を設定または返します。
- `add_function(value)` - 既存の値に 1 つの関数を追加します。
- `params(value)` / `set_params(value)` / `get_params()` - パラメーターを設定または返します。

</NextChannel>

<NextChannel action="include">

- `new()`

    SDK のデフォルト値で初期化された値を作成します。

- `functions(value)` / `set_functions(value)` / `get_functions()`

    関数を設定または返します。

- `add_function(value)`

    既存の値に 1 つの関数を追加します。

- `params(value)` / `set_params(value)` / `get_params()`

    パラメーターを設定または返します。

</NextChannel>

## 例\{#example}

```rust
let score = FunctionScore::new()
    .add_function(boost_ranker);
let request = SearchRequest::builder()
    .collection_name("my_collection")
    .vector_field("embedding")
    .vectors(SearchVectors::Float(vec![vec![0.1, 0.2, 0.3, 0.4]]))
    .rerank(score)
    .build()?;
```
