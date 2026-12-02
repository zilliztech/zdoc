---
title: "DataType | Rust"
slug: /rust/rust/Collections-DataType
sidebar_label: "DataType"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此枚举指定 Collection 字段的数据类型。构造 FieldSchema 时，请传入 `DataType` 值。 | Rust"
type: origin
token: shared-Collections-DataType
displayed_sidebar: rustSidebar

---

# DataType

此枚举指定 Collection 字段的数据类型。构造 [FieldSchema](./Collections-FieldSchema) 时，请传入 `DataType` 值。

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

**常量：**

- **Unknown**

    未指定或无法识别的字段类型。这是默认值。

- **Bool**

    布尔值，`true` 或 `false`。

- **Int8**

    8 位有符号整数。

- **Int16**

    16 位有符号整数。

- **Int32**

    32 位有符号整数。

- **Int64**

    64 位有符号整数。

- **Float**

    32 位 IEEE 754 浮点数。

- **Double**

    64 位 IEEE 754 浮点数。

- **VarChar**

    可变长度 UTF-8 字符串。使用 `max_length` 限制其大小。

- **Json**

    按原样存储的 JSON 文档。

- **Geometry**

    空间查询使用的 Geometry 值（采用 WKT 编码）。

- **Text**

    可进行全文搜索的 UTF-8 字符串，通常由 BM25 函数使用。与 `VarChar` 不同，它没有 `max_length` 约束。

- **Timestamptz**

    带时区的时间戳。

- **Array**

    由标量元素组成的数组，所有元素的类型相同。

- **Struct**

    由具名子字段组成的嵌套结构体。

- **FloatVector**

    由 32 位浮点数组成的稠密向量。

- **BinaryVector**

    以打包字节形式存储的稠密二进制向量。

- **Float16Vector**

    由 IEEE 754 半精度浮点数组成的稠密向量。

- **BFloat16Vector**

    由 bfloat16 值组成的稠密向量。

- **SparseFloatVector**

    以维度索引到浮点值的映射形式存储的稀疏向量。

- **Int8Vector**

    由 8 位有符号整数组成的稠密向量。

## 示例\{#example}

```rust
let schema = CollectionSchema::new()
    .add_field(FieldSchema::new().name("id").data_type(DataType::Int64).primary_key(true))
    .add_field(FieldSchema::new().name("embedding").data_type(DataType::FloatVector).dimension(4));
```
