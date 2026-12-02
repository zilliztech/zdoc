---
title: "FilterTemplateValue | Rust"
slug: /rust/rust/Vector-FilterTemplateValue
sidebar_label: "FilterTemplateValue"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この列挙型は、検索またはクエリ内のフィルターテンプレートから参照される型付きプレースホルダー値を表します。 | Rust"
type: origin
token: shared-Vector-FilterTemplateValue
displayed_sidebar: rustSidebar

---

# FilterTemplateValue

この列挙型は、検索またはクエリ内のフィルターテンプレートから参照される型付きプレースホルダー値を表します。

```rust
pub enum FilterTemplateValue {
    Bool(bool),
    Int64(i64),
    Float(f64),
    String(String),
    BoolArray(Vec<bool>),
    Int64Array(Vec<i64>),
    FloatArray(Vec<f64>),
    StringArray(Vec<String>),
    Bytes(Vec<u8>),
}
```

**定数：**

- **Bool(bool)**

    ブール値のテンプレート値です。

- **Int64(i64)**

    64 ビット整数のテンプレート値です。

- **Float(f64)**

    浮動小数点のテンプレート値です。

- **String(String)**

    文字列のテンプレート値です。

- **BoolArray(Vec&lt;bool&gt;)**

    ブール値配列のテンプレート値です。

- **Int64Array(Vec&lt;i64&gt;)**

    int64 配列のテンプレート値です。

- **FloatArray(Vec&lt;f64&gt;)**

    浮動小数点配列のテンプレート値です。

- **StringArray(Vec&lt;String&gt;)**

    文字列配列のテンプレート値です。

- **Bytes(Vec&lt;u8&gt;)**

    生のバイト列のテンプレート値です。クライアントで構築されたメンバーシップフィルター blob（たとえば、`BloomFilterBuilder` または `RoaringBitmapBuilder` の blob）を保持するために使用されます。

`FilterTemplateValue` は、各スカラー型および配列型に対して `From` 変換を実装しているため、`.into()` を使用して値を構築できます。

## 例\{#example}

```rust
let templates: HashMap<String, FilterTemplateValue> = HashMap::from([
    ("ids".into(), FilterTemplateValue::Int64Array(vec![1, 2, 3])),
    ("tag".into(), FilterTemplateValue::String("active".into())),
]);
```
