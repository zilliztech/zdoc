---
title: "Function | Rust"
slug: /rust/rust/Function-Function
sidebar_label: "Function"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "BM25 やテキスト埋め込み関数など、入力フィールドを出力フィールドにマッピングするコレクション関数の定義です。 | Rust"
type: origin
token: shared-Function-Function
displayed_sidebar: rustSidebar

---

# Function

BM25 やテキスト埋め込み関数など、入力フィールドを出力フィールドにマッピングするコレクション関数の定義です。

```rust
pub struct Function
```

**パラメーター:**

- `id: i64`

    サーバーによって割り当てられる関数の ID です。

- `name: String`

    関数の名前です。

- `description: String`

    関数の説明です。

- `function_type: FunctionType`

    関数の型です。詳細は、[FunctionType](./Collections-FunctionType) を参照してください。

    検索およびハイブリッド検索のリランキングで使用される関数ベースのリランカーは、`Function` にデリファレンスします（[関連する型](#related-types) を参照）。

- `input_fields: Vec<String>`

    関数が使用する入力フィールドの名前です。

- `output_fields: Vec<String>`

    関数が生成する出力フィールドの名前です。

- `input_field_ids: Vec<i64>`

    サーバーによって割り当てられる入力フィールドの ID です。

- `output_field_ids: Vec<i64>`

    サーバーによって割り当てられる出力フィールドの ID です。

- `params: HashMap<String, String>`

    BM25 用の `enable_analyzer` などの関数パラメーターです。

**メソッド:**

<NextChannel action="exclude">

- `new()` - SDK のデフォルト値で初期化された値を作成します。
- `name(value)` / `set_name(value)` / `get_name()` - 関数名を設定または返します。
- `description(value)` / `set_description(value)` / `get_description()` - 説明を設定または返します。
- `function_type(value)` / `set_function_type(value)` / `get_function_type()` - 関数の型を設定または返します。
- `input_fields(values)` / `set_input_fields(values)` / `get_input_fields()` - 入力フィールドを設定または返します。
- `output_fields(values)` / `set_output_fields(values)` / `get_output_fields()` - 出力フィールドを設定または返します。
- `get_id()` - 関数 ID を返します。
- `params(value)` / `set_params(value)` / `get_params()` - 関数パラメーターを設定または返します。
- `add_input_field(value)` - 入力フィールドを1つ追加します。
- `add_output_field(value)` - 出力フィールドを1つ追加します。
- `param(key, value)` - 関数パラメーターを1つ設定します。

</NextChannel>

<NextChannel action="include">

- `new()`

    SDK のデフォルト値で初期化された値を作成します。

- `name(value)` / `set_name(value)` / `get_name()`

    関数名を設定または返します。

- `description(value)` / `set_description(value)` / `get_description()`

    説明を設定または返します。

- `function_type(value)` / `set_function_type(value)` / `get_function_type()`

    関数の型を設定または返します。

- `input_fields(values)` / `set_input_fields(values)` / `get_input_fields()`

    入力フィールドを設定または返します。

- `output_fields(values)` / `set_output_fields(values)` / `get_output_fields()`

    出力フィールドを設定または返します。

- `get_id()`

    関数 ID を返します。

- `params(value)` / `set_params(value)` / `get_params()`

    関数パラメーターを設定または返します。

- `add_input_field(value)`

    入力フィールドを1つ追加します。

- `add_output_field(value)`

    出力フィールドを1つ追加します。

- `param(key, value)`

    関数パラメーターを1つ設定します。

</NextChannel>

## 関連する型\{#related-types}

- [RRFRerank](./Function-RRFRerank)

- [WeightedRerank](./Function-WeightedRerank)

- [BoostRerank](./Function-BoostRerank)

- [DecayRerank](./Function-DecayRerank)

- [ModelRerank](./Function-ModelRerank)

## 例\{#example}

```rust
let function = Function::new()
    .name("bm25_title")
    .function_type(FunctionType::Bm25)
    .add_input_field("title")
    .add_output_field("title_vector")
    .param("enable_analyzer", "true");

let request = AddFunctionFieldRequest::builder()
    .collection_name("books")
    .field(
        FieldSchema::new()
            .name("title_vector")
            .data_type(DataType::SparseFloatVector),
    )
    .function(function)
    .build()?;
client.add_function_field(request).await?;
```
