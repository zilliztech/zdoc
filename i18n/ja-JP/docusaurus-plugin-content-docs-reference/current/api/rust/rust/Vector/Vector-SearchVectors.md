---
title: "SearchVectors | Rust"
slug: /rust/rust/Vector-SearchVectors
sidebar_label: "SearchVectors"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この enum は、検索リクエストで受け入れられるベクトル入力またはテキスト入力を表します。 | Rust"
type: origin
token: shared-Vector-SearchVectors
displayed_sidebar: rustSidebar

---

# SearchVectors

この enum は、検索リクエストで受け入れられるベクトル入力またはテキスト入力を表します。

```rust
pub enum SearchVectors {
    Float(Vec<Vec<f32>>),
    Binary(Vec<Vec<u8>>),
    Float16(Vec<Vec<u16>>),
    BFloat16(Vec<Vec<u16>>),
    SparseFloat(Vec<SparseVector>),
    Int8(Vec<Vec<i8>>),
    EmbeddedText(Vec<String>),
    EmbeddingLists(Vec<EmbeddingList>),
}
```

**定数:**

- **Float(Vec&lt;Vec&lt;f32&gt;&gt;)**

    32 ビット浮動小数点数の密ベクトルです。クエリごとに 1 つのスライスを使用します。

- **Binary(Vec&lt;Vec&lt;u8&gt;&gt;)**

    パックされたバイトとして格納されるバイナリベクトルです。クエリごとに 1 つのスライスを使用します。

- **Float16(Vec&lt;Vec&lt;u16&gt;&gt;)**

    半精度の浮動小数点ベクトルです。クエリごとに 1 つのスライスを使用します。

- **BFloat16(Vec&lt;Vec&lt;u16&gt;&gt;)**

    BFloat16 ベクトルです。クエリごとに 1 つのスライスを使用します。

- **SparseFloat(Vec&lt;SparseVector&gt;)**

    スパースベクトルです。クエリごとに 1 つです。

- **Int8(Vec&lt;Vec&lt;i8&gt;&gt;)**

    Int8 ベクトルです。クエリごとに 1 つのスライスを使用します。

- **EmbeddedText(Vec&lt;String&gt;)**

    検索のためにサーバーによって埋め込まれるプレーンテキスト入力です。

- **EmbeddingLists(Vec&lt;EmbeddingList&gt;)**

    struct ベクトル入力です。各入力は独自の埋め込みリストを保持します。

## EmbeddingList\{#embeddinglist}

struct ベクトル検索で使用される埋め込みのリストです。

```rust
pub struct EmbeddingList
```

**パラメーター:**

- `values: EmbeddingListValues`

    リストのベクトルペイロードです。各埋め込みリストは型が均一です。つまり、1 つのリスト内のすべてのベクトルは同じ要素型（`Float`、`Binary`、または `Int8`）を使用し、struct ベクトル検索でサーバーが想定する `EmbList*` プレースホルダーと一致します。

**メソッド:**

<NextChannel action="exclude">

- `new()` - SDK のデフォルト値で初期化された値を作成します。
- `vectors(value)` / `set_vectors(value)` / `get_vectors()` - 浮動小数点ベクトルを設定または返します。
- `add_vector(value)` - 既存の値に浮動小数点ベクトルを 1 つ追加します。
- `binary_vectors(value)` / `set_binary_vectors(value)` / `get_binary_vectors()` - バイナリベクトル（パックされたバイト）を設定または返します。`get_binary_vectors()` は、リストがバイナリ型でない場合に `None` を返します。
- `add_binary_vector(value)` - 既存の値にバイナリベクトルを 1 つ追加します。
- `int8_vectors(value)` / `set_int8_vectors(value)` / `get_int8_vectors()` - int8 ベクトルを設定または返します。`get_int8_vectors()` は、リストが int8 型でない場合に `None` を返します。
- `add_int8_vector(value)` - 既存の値に int8 ベクトルを 1 つ追加します。

</NextChannel>

<NextChannel action="include">

- `new()`

    SDK のデフォルト値で初期化された値を作成します。

- `vectors(value)` / `set_vectors(value)` / `get_vectors()`

    浮動小数点ベクトルを設定または返します。

- `add_vector(value)`

    既存の値に浮動小数点ベクトルを 1 つ追加します。

- `binary_vectors(value)` / `set_binary_vectors(value)` / `get_binary_vectors()`

    バイナリベクトル（パックされたバイト）を設定または返します。`get_binary_vectors()` は、リストがバイナリ型でない場合に `None` を返します。

- `add_binary_vector(value)`

    既存の値にバイナリベクトルを 1 つ追加します。

- `int8_vectors(value)` / `set_int8_vectors(value)` / `get_int8_vectors()`

    int8 ベクトルを設定または返します。`get_int8_vectors()` は、リストが int8 型でない場合に `None` を返します。

- `add_int8_vector(value)`

    既存の値に int8 ベクトルを 1 つ追加します。

</NextChannel>

## EmbeddingListValues\{#embeddinglistvalues}

1 つの struct ベクトル埋め込みリストに含まれるベクトルペイロードです。

```rust
pub enum EmbeddingListValues
```

**定数:**

- `Float(Vec<Vec<f32>>)`

    32 ビット浮動小数点ベクトルです。クエリごとに 1 つのスライスを使用します。

- `Binary(Vec<Vec<u8>>)`

    パックされたバイトとして格納されるバイナリベクトルです。クエリごとに 1 つのスライスを使用します。

- `Int8(Vec<Vec<i8>>)`

    Int8 ベクトルです。クエリごとに 1 つのスライスを使用します。

## 例\{#example}

```rust
let request = SearchRequest::builder()
    .collection_name("books")
    .vector_field("struct_vec")
    .vectors(SearchVectors::EmbeddingLists(vec![
        EmbeddingList::new().int8_vectors(vec![vec![1, -2, 3]]),
        EmbeddingList::new().binary_vectors(vec![vec![0b10101010]]),
    ]))
    .limit(5)
    .build()?;
```
