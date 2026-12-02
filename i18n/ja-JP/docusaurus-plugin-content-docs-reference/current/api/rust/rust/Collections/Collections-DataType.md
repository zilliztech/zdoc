---
title: "DataType | Rust"
slug: /rust/rust/Collections-DataType
sidebar_label: "DataType"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この列挙型は、コレクションのフィールドのデータ型を指定します。FieldSchema を構築する際に `DataType` の値を渡します。 | Rust"
type: origin
token: shared-Collections-DataType
displayed_sidebar: rustSidebar

---

# DataType

この列挙型は、コレクションのフィールドのデータ型を指定します。[FieldSchema](./Collections-FieldSchema) を構築する際に `DataType` の値を渡します。

```rust
pub enum DataType {
    Unknown,
    Bool,
    Int8,
    Int16,
    Int32,
    Int64,
    Float,
    Double,
    VarChar,
    Json,
    Geometry,
    Text,
    Timestamptz,
    Array,
    Struct,
    FloatVector,
    BinaryVector,
    Float16Vector,
    BFloat16Vector,
    SparseFloatVector,
    Int8Vector,
}
```

**定数：**

- **Unknown**

    未指定または認識されないフィールド型です。これがデフォルトです。

- **Bool**

    `true` または `false` の真偽値です。

- **Int8**

    8 ビットの符号付き整数です。

- **Int16**

    16 ビットの符号付き整数です。

- **Int32**

    32 ビットの符号付き整数です。

- **Int64**

    64 ビットの符号付き整数です。

- **Float**

    32 ビット IEEE 754 浮動小数点数です。

- **Double**

    64 ビット IEEE 754 浮動小数点数です。

- **VarChar**

    可変長の UTF-8 文字列です。サイズは `max_length` で制限します。

- **Json**

    JSON ドキュメントをそのまま保存します。

- **Geometry**

    空間クエリで使用するジオメトリ値です（WKT エンコード）。

- **Text**

    全文検索可能な UTF-8 文字列で、通常は BM25 関数で使用されます。`VarChar` と異なり、`max_length` 制約はありません。

- **Timestamptz**

    タイムゾーン付きのタイムスタンプです。

- **Array**

    すべて同じ要素型を持つスカラー要素の配列です。

- **Struct**

    名前付きサブフィールドで構成されるネストされた構造体です。

- **FloatVector**

    32 ビット浮動小数点数の密ベクトルです。

- **BinaryVector**

    パックされたバイトとして保存される密バイナリベクトルです。

- **Float16Vector**

    IEEE 754 半精度浮動小数点数の密ベクトルです。

- **BFloat16Vector**

    bfloat16 値の密ベクトルです。

- **SparseFloatVector**

    次元インデックスから浮動小数点値へのマップとして保存されるスパースベクトルです。

- **Int8Vector**

    8 ビット符号付き整数の密ベクトルです。

## 例\{#example}

```rust
let schema = CollectionSchema::new()
    .add_field(FieldSchema::new().name("id").data_type(DataType::Int64).primary_key(true))
    .add_field(FieldSchema::new().name("embedding").data_type(DataType::FloatVector).dimension(4));
```
