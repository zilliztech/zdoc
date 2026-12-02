---
title: "FieldData | Rust"
slug: /rust/rust/Vector-FieldData
sidebar_label: "FieldData"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "insert リクエストおよび upsert リクエストで使用され、query および search の出力フィールドで返される、列指向のフィールド値です。 | Rust"
type: origin
token: shared-Vector-FieldData
displayed_sidebar: rustSidebar

---

# FieldData

insert リクエストおよび upsert リクエストで使用され、query および search の出力フィールドで返される、列指向のフィールド値です。

```rust
pub enum FieldData {
    Bool { name: String, values: Vec<bool> },
    Int8 { name: String, values: Vec<i8> },
    Int16 { name: String, values: Vec<i16> },
    Int32 { name: String, values: Vec<i32> },
    Int64 { name: String, values: Vec<i64> },
    Float { name: String, values: Vec<f32> },
    Double { name: String, values: Vec<f64> },
    VarChar { name: String, values: Vec<String> },
    Json { name: String, values: Vec<serde_json::Value> },
    Geometry { name: String, values: Vec<String> },
    Timestamptz { name: String, values: Vec<String> },
    ArrayBool { name: String, values: Vec<Vec<bool>> },
    ArrayInt8 { name: String, values: Vec<Vec<i8>> },
    ArrayInt16 { name: String, values: Vec<Vec<i16>> },
    ArrayInt32 { name: String, values: Vec<Vec<i32>> },
    ArrayInt64 { name: String, values: Vec<Vec<i64>> },
    ArrayFloat { name: String, values: Vec<Vec<f32>> },
    ArrayDouble { name: String, values: Vec<Vec<f64>> },
    ArrayVarChar { name: String, values: Vec<Vec<String>> },
    Struct { name: String, values: Vec<Vec<StructValue>> },
    FloatVector { name: String, values: Vec<Vec<f32>> },
    BinaryVector { name: String, values: Vec<Vec<u8>> },
    Float16Vector { name: String, values: Vec<Vec<u16>> },
    BFloat16Vector { name: String, values: Vec<Vec<u16>> },
    SparseFloatVector { name: String, values: Vec<SparseVector> },
    Int8Vector { name: String, values: Vec<Vec<i8>> },
    Nullable { data: Box<FieldData>, valid_data: Vec<bool> },
}
```

各バリアントは、コレクションスキーマと共有される `name` フィールド、および行順でそのフィールドの `values` を保持します。

**定数:**

- **Bool \{ name: String, values: Vec&lt;bool&gt; }**

    ブール値です。

- **Int8 \{ name: String, values: Vec&lt;i8&gt; }**

    8 ビット符号付き整数値です。

- **Int16 \{ name: String, values: Vec&lt;i16&gt; }**

    16 ビット符号付き整数値です。

- **Int32 \{ name: String, values: Vec&lt;i32&gt; }**

    32 ビット符号付き整数値です。

- **Int64 \{ name: String, values: Vec&lt;i64&gt; }**

    64 ビット符号付き整数値です。

- **Float \{ name: String, values: Vec&lt;f32&gt; }**

    32 ビット浮動小数点値です。

- **Double \{ name: String, values: Vec&lt;f64&gt; }**

    64 ビット浮動小数点値です。

- **VarChar \{ name: String, values: Vec&lt;String&gt; }**

    可変長 UTF-8 文字列値です。[DataType](./Collections-DataType)::`Text` スキーマフィールドの値も、このバリアントを使用して指定します。

- **Json \{ name: String, values: Vec&lt;serde_json::Value&gt; }**

    JSON ドキュメント値です。

- **Geometry \{ name: String, values: Vec&lt;String&gt; }**

    WKT 文字列としてエンコードされたジオメトリ値です。

- **Timestamptz \{ name: String, values: Vec&lt;String&gt; }**

    タイムゾーン付きタイムスタンプ値です。

- **ArrayBool \{ name: String, values: Vec&lt;Vec&lt;bool&gt;&gt; }**

    ブール要素の配列です。

- **ArrayInt8 \{ name: String, values: Vec&lt;Vec&lt;i8&gt;&gt; }**

    8 ビット符号付き整数要素の配列です。

- **ArrayInt16 \{ name: String, values: Vec&lt;Vec&lt;i16&gt;&gt; }**

    16 ビット符号付き整数要素の配列です。

- **ArrayInt32 \{ name: String, values: Vec&lt;Vec&lt;i32&gt;&gt; }**

    32 ビット符号付き整数要素の配列です。

- **ArrayInt64 \{ name: String, values: Vec&lt;Vec&lt;i64&gt;&gt; }**

    64 ビット符号付き整数要素の配列です。

- **ArrayFloat \{ name: String, values: Vec&lt;Vec&lt;f32&gt;&gt; }**

    32 ビット浮動小数点要素の配列です。

- **ArrayDouble \{ name: String, values: Vec&lt;Vec&lt;f64&gt;&gt; }**

    64 ビット浮動小数点要素の配列です。

- **ArrayVarChar \{ name: String, values: Vec&lt;Vec&lt;String&gt;&gt; }**

    UTF-8 文字列要素の配列です。

- **Struct \{ name: String, values: Vec&lt;Vec&lt;StructValue&gt;&gt; }**

    構造体値です。各値は、名前付きサブフィールド値のリストです。

- **FloatVector \{ name: String, values: Vec&lt;Vec&lt;f32&gt;&gt; }**

    密な float ベクトルです。各行に 1 つのベクトルが含まれます。

- **BinaryVector \{ name: String, values: Vec&lt;Vec&lt;u8&gt;&gt; }**

    パックされたバイトとして格納される密なバイナリベクトルです。各行に 1 つのベクトルが含まれます。

- **Float16Vector \{ name: String, values: Vec&lt;Vec&lt;u16&gt;&gt; }**

    密な半精度浮動小数点ベクトルです。各行に 1 つのベクトルが含まれます。

- **BFloat16Vector \{ name: String, values: Vec&lt;Vec&lt;u16&gt;&gt; }**

    密な bfloat16 ベクトルです。各行に 1 つのベクトルが含まれます。

- **SparseFloatVector \{ name: String, values: Vec&lt;SparseVector&gt; }**

    スパース float ベクトルです。各行に 1 つ含まれます。

- **Int8Vector \{ name: String, values: Vec&lt;Vec&lt;i8&gt;&gt; }**

    密な int8 ベクトルです。各行に 1 つのベクトルが含まれます。

- **Nullable \{ data: Box&lt;FieldData&gt;, valid_data: Vec&lt;bool&gt; }**

    null 許容フィールド値と、行ごとの有効性ビットマップを組み合わせたものです。

**メソッド:**

- `name()` (*&str*) -

    コレクションスキーマと共有されるフィールド名を返します。

- `len()` (*usize*) -

    フィールド内の値の数を返します。

- `is_empty()` (*bool*) -

    フィールドに値がないかどうかを示します。

- `is_null(index: usize)` (*bool*) -

    指定されたインデックスにある値が null かどうかを、`Nullable` の有効性ビットマップに従って示します。フィールドが `Nullable` でない場合、またはインデックスが範囲外の場合は、`false` を返します。

- `inner()` (*&FieldData*) -

    `Nullable` フィールドのラップされたフィールドデータを返します。

- `valid_data()` (*Option&lt;&[bool]&gt;*) -

    `Nullable` フィールドの行ごとの有効性ビットマップを返します。

- `nullable(data: FieldData, valid_data: Vec<bool>)` / `with_validity(valid_data: Vec<bool>)` -

    有効性ビットマップ付きの `Nullable` フィールドを構築または変換します。どちらも `Result<Self>` を返します。

**型付きアクセサー:**

- `as_bool()`, `as_int8()`, `as_int16()`, `as_int32()`, `as_int64()`, `as_float()`, `as_double()`, `as_varchar()`, `as_json()`, `as_geometry()`, `as_timestamptz()`, `as_struct()` -

    各メソッドは、フィールドが対応するバリアントと一致する場合にスカラー値を保持する `Option<&[...]>` を返し、それ以外の場合は `None` を返します。

- `as_array_bool()`, `as_array_int8()`, `as_array_int16()`, `as_array_int32()`, `as_array_int64()`, `as_array_float()`, `as_array_double()`, `as_array_varchar()` -

    各メソッドは、フィールドが対応する配列バリアントと一致する場合に配列値を保持する `Option<&[Vec<...>]>` を返し、それ以外の場合は `None` を返します。

- `as_float_vectors()`, `as_binary_vectors()`, `as_float16_vectors()`, `as_bfloat16_vectors()`, `as_sparse_float_vectors()`, `as_int8_vectors()` -

    各メソッドは、フィールドが対応するベクトルバリアントと一致する場合にベクトルを保持する `Option<&[Vec<...>]>` を返し、それ以外の場合は `None` を返します。

## 例\{#example}

```rust
let columns = vec![
    FieldData::Int64 {
        name: "id".into(),
        values: vec![1, 2],
    },
    FieldData::FloatVector {
        name: "embedding".into(),
        values: vec![vec![0.1, 0.2], vec![0.3, 0.4]],
    },
];
```
