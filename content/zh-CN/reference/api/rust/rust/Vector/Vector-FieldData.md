---
title: "FieldData | Rust"
slug: /rust/rust/Vector-FieldData
sidebar_label: "FieldData"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "用于插入和 upsert 请求、并在查询和搜索输出字段中返回的列式字段值。 | Rust"
type: origin
token: shared-Vector-FieldData
displayed_sidebar: rustSidebar

---

# FieldData

用于插入和 upsert 请求、并在查询和搜索输出字段中返回的列式字段值。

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

每个变体都包含与 Collection Schema 共享的字段 `name`，以及按行顺序排列的字段 `values`。

**常量：**

- **Bool \{ name: String, values: Vec&lt;bool&gt; }**

    布尔值。

- **Int8 \{ name: String, values: Vec&lt;i8&gt; }**

    8 位有符号整数值。

- **Int16 \{ name: String, values: Vec&lt;i16&gt; }**

    16 位有符号整数值。

- **Int32 \{ name: String, values: Vec&lt;i32&gt; }**

    32 位有符号整数值。

- **Int64 \{ name: String, values: Vec&lt;i64&gt; }**

    64 位有符号整数值。

- **Float \{ name: String, values: Vec&lt;f32&gt; }**

    32 位浮点值。

- **Double \{ name: String, values: Vec&lt;f64&gt; }**

    64 位浮点值。

- **VarChar \{ name: String, values: Vec&lt;String&gt; }**

    变长 UTF-8 字符串值。对于 [DataType](./Collections-DataType)::`Text` Schema 字段，其值也通过此变体提供。

- **Json \{ name: String, values: Vec&lt;serde_json::Value&gt; }**

    JSON 文档值。

- **Geometry \{ name: String, values: Vec&lt;String&gt; }**

    编码为 WKT 字符串的 Geometry 值。

- **Timestamptz \{ name: String, values: Vec&lt;String&gt; }**

    带时区的时间戳值。

- **ArrayBool \{ name: String, values: Vec&lt;Vec&lt;bool&gt;&gt; }**

    由布尔元素组成的数组。

- **ArrayInt8 \{ name: String, values: Vec&lt;Vec&lt;i8&gt;&gt; }**

    由 8 位有符号整数元素组成的数组。

- **ArrayInt16 \{ name: String, values: Vec&lt;Vec&lt;i16&gt;&gt; }**

    由 16 位有符号整数元素组成的数组。

- **ArrayInt32 \{ name: String, values: Vec&lt;Vec&lt;i32&gt;&gt; }**

    由 32 位有符号整数元素组成的数组。

- **ArrayInt64 \{ name: String, values: Vec&lt;Vec&lt;i64&gt;&gt; }**

    由 64 位有符号整数元素组成的数组。

- **ArrayFloat \{ name: String, values: Vec&lt;Vec&lt;f32&gt;&gt; }**

    由 32 位浮点元素组成的数组。

- **ArrayDouble \{ name: String, values: Vec&lt;Vec&lt;f64&gt;&gt; }**

    由 64 位浮点元素组成的数组。

- **ArrayVarChar \{ name: String, values: Vec&lt;Vec&lt;String&gt;&gt; }**

    由 UTF-8 字符串元素组成的数组。

- **Struct \{ name: String, values: Vec&lt;Vec&lt;StructValue&gt;&gt; }**

    Struct 值，每个值都是一个由具名子字段值组成的列表。

- **FloatVector \{ name: String, values: Vec&lt;Vec&lt;f32&gt;&gt; }**

    稠密浮点向量，每行一个向量。

- **BinaryVector \{ name: String, values: Vec&lt;Vec&lt;u8&gt;&gt; }**

    以打包字节形式存储的稠密二进制向量，每行一个向量。

- **Float16Vector \{ name: String, values: Vec&lt;Vec&lt;u16&gt;&gt; }**

    稠密半精度浮点向量，每行一个向量。

- **BFloat16Vector \{ name: String, values: Vec&lt;Vec&lt;u16&gt;&gt; }**

    稠密 bfloat16 向量，每行一个向量。

- **SparseFloatVector \{ name: String, values: Vec&lt;SparseVector&gt; }**

    稀疏浮点向量，每行一个。

- **Int8Vector \{ name: String, values: Vec&lt;Vec&lt;i8&gt;&gt; }**

    稠密 int8 向量，每行一个向量。

- **Nullable \{ data: Box&lt;FieldData&gt;, valid_data: Vec&lt;bool&gt; }**

    与逐行有效性位图配对的可空字段值。

**方法：**

<NextChannel action="exclude">

- `name()` (*&str*) -

    返回与 Collection Schema 共享的字段名称。

- `len()` (*usize*) -

    返回该字段中值的数量。

- `is_empty()` (*bool*) -

    该字段是否没有值。

- `is_null(index: usize)` (*bool*) -

    根据 `Nullable` 有效性位图，判断给定索引处的值是否为 null。如果字段不是 `Nullable` 或索引越界，则返回 `false`。

- `inner()` (*&FieldData*) -

    返回 `Nullable` 字段所包装的字段数据。

- `valid_data()` (*Option&lt;&[bool]&gt;*) -

    返回 `Nullable` 字段的逐行有效性位图。

- `nullable(data: FieldData, valid_data: Vec<bool>)` / `with_validity(valid_data: Vec<bool>)` -

    构造一个带有效性位图的 `Nullable` 字段，或转换为该字段。两者都返回 `Result<Self>`。

</NextChannel>

<NextChannel action="include">

- `name()` (*&str*)

    返回与 Collection Schema 共享的字段名称。

- `len()` (*usize*)

    返回该字段中值的数量。

- `is_empty()` (*bool*)

    该字段是否没有值。

- `is_null(index: usize)` (*bool*)

    根据 `Nullable` 有效性位图，判断给定索引处的值是否为 null。如果字段不是 `Nullable` 或索引越界，则返回 `false`。

- `inner()` (*&FieldData*)

    返回 `Nullable` 字段所包装的字段数据。

- `valid_data()` (*Option&lt;&[bool]&gt;*)

    返回 `Nullable` 字段的逐行有效性位图。

- `nullable(data: FieldData, valid_data: Vec<bool>)` / `with_validity(valid_data: Vec<bool>)`

    构造一个带有效性位图的 `Nullable` 字段，或转换为该字段。两者都返回 `Result<Self>`。

</NextChannel>

**类型化访问器：**

<NextChannel action="exclude">

- `as_bool()`, `as_int8()`, `as_int16()`, `as_int32()`, `as_int64()`, `as_float()`, `as_double()`, `as_varchar()`, `as_json()`, `as_geometry()`, `as_timestamptz()`, `as_struct()` -

    当字段与相应变体匹配时，每个访问器返回包含标量值的 `Option<&[...]>`，否则返回 `None`。

- `as_array_bool()`, `as_array_int8()`, `as_array_int16()`, `as_array_int32()`, `as_array_int64()`, `as_array_float()`, `as_array_double()`, `as_array_varchar()` -

    当字段与相应数组变体匹配时，每个访问器返回包含数组值的 `Option<&[Vec<...>]>`，否则返回 `None`。

- `as_float_vectors()`, `as_binary_vectors()`, `as_float16_vectors()`, `as_bfloat16_vectors()`, `as_sparse_float_vectors()`, `as_int8_vectors()` -

    当字段与相应向量变体匹配时，每个访问器返回包含向量的 `Option<&[Vec<...>]>`，否则返回 `None`。

</NextChannel>

<NextChannel action="include">

- `as_bool()`, `as_int8()`, `as_int16()`, `as_int32()`, `as_int64()`, `as_float()`, `as_double()`, `as_varchar()`, `as_json()`, `as_geometry()`, `as_timestamptz()`, `as_struct()`

    当字段与相应变体匹配时，每个访问器返回包含标量值的 `Option<&[...]>`，否则返回 `None`。

- `as_array_bool()`, `as_array_int8()`, `as_array_int16()`, `as_array_int32()`, `as_array_int64()`, `as_array_float()`, `as_array_double()`, `as_array_varchar()`

    当字段与相应数组变体匹配时，每个访问器返回包含数组值的 `Option<&[Vec<...>]>`，否则返回 `None`。

- `as_float_vectors()`, `as_binary_vectors()`, `as_float16_vectors()`, `as_bfloat16_vectors()`, `as_sparse_float_vectors()`, `as_int8_vectors()`

    当字段与相应向量变体匹配时，每个访问器返回包含向量的 `Option<&[Vec<...>]>`，否则返回 `None`。

</NextChannel>

## 示例\{#example}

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
