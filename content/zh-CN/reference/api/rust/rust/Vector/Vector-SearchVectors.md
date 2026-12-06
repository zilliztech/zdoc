---
title: "SearchVectors | Rust"
slug: /rust/rust/Vector-SearchVectors
sidebar_label: "SearchVectors"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此枚举表示搜索请求接受的向量或文本输入。 | Rust"
type: origin
token: shared-Vector-SearchVectors
displayed_sidebar: rustSidebar

---

# SearchVectors

此枚举表示搜索请求接受的向量或文本输入。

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

**常量：**

- **Float(Vec&lt;Vec&lt;f32&gt;&gt;)**

    32 位浮点数的稠密向量，每个查询一个切片。

- **Binary(Vec&lt;Vec&lt;u8&gt;&gt;)**

    以打包字节形式存储的二进制向量，每个查询一个切片。

- **Float16(Vec&lt;Vec&lt;u16&gt;&gt;)**

    半精度浮点向量，每个查询一个切片。

- **BFloat16(Vec&lt;Vec&lt;u16&gt;&gt;)**

    BFloat16 向量，每个查询一个切片。

- **SparseFloat(Vec&lt;SparseVector&gt;)**

    稀疏向量，每个查询一个。

- **Int8(Vec&lt;Vec&lt;i8&gt;&gt;)**

    Int8 向量，每个查询一个切片。

- **EmbeddedText(Vec&lt;String&gt;)**

    由服务器嵌入以供搜索的纯文本输入。

- **EmbeddingLists(Vec&lt;EmbeddingList&gt;)**

    结构向量输入，每个输入各自携带一个嵌入列表。

## EmbeddingList\{#embeddinglist}

用于结构向量搜索的嵌入列表。

```rust
pub struct EmbeddingList
```

**参数：**

- `values: EmbeddingListValues`

    列表的向量载荷。每个嵌入列表都是类型同构的：同一列表中的所有向量使用相同的元素类型（`Float`、`Binary` 或 `Int8`），并与服务器在结构向量搜索中所期望的 `EmbList*` 占位符相匹配。

**方法：**

<NextChannel action="exclude">

- `new()` - 创建一个使用其 SDK 默认值初始化的值。
- `vectors(value)` / `set_vectors(value)` / `get_vectors()` - 设置或返回浮点向量。
- `add_vector(value)` - 向现有值中添加一个浮点向量。
- `binary_vectors(value)` / `set_binary_vectors(value)` / `get_binary_vectors()` - 设置二进制向量（打包字节）或返回它们；当列表不是二进制类型时，`get_binary_vectors()` 返回 `None`。
- `add_binary_vector(value)` - 向现有值中添加一个二进制向量。
- `int8_vectors(value)` / `set_int8_vectors(value)` / `get_int8_vectors()` - 设置 Int8 向量或返回它们；当列表不是 Int8 类型时，`get_int8_vectors()` 返回 `None`。
- `add_int8_vector(value)` - 向现有值中添加一个 Int8 向量。

</NextChannel>

<NextChannel action="include">

- `new()`

    创建一个使用其 SDK 默认值初始化的值。

- `vectors(value)` / `set_vectors(value)` / `get_vectors()`

    设置或返回浮点向量。

- `add_vector(value)`

    向现有值中添加一个浮点向量。

- `binary_vectors(value)` / `set_binary_vectors(value)` / `get_binary_vectors()`

    设置二进制向量（打包字节）或返回它们；当列表不是二进制类型时，`get_binary_vectors()` 返回 `None`。

- `add_binary_vector(value)`

    向现有值中添加一个二进制向量。

- `int8_vectors(value)` / `set_int8_vectors(value)` / `get_int8_vectors()`

    设置 Int8 向量或返回它们；当列表不是 Int8 类型时，`get_int8_vectors()` 返回 `None`。

- `add_int8_vector(value)`

    向现有值中添加一个 Int8 向量。

</NextChannel>

## EmbeddingListValues\{#embeddinglistvalues}

一个结构向量嵌入列表所持有的向量载荷。

```rust
pub enum EmbeddingListValues
```

**常量：**

- `Float(Vec<Vec<f32>>)`

    32 位浮点向量，每个查询一个切片。

- `Binary(Vec<Vec<u8>>)`

    以打包字节形式存储的二进制向量，每个查询一个切片。

- `Int8(Vec<Vec<i8>>)`

    Int8 向量，每个查询一个切片。

## Example\{#example}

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
