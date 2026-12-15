---
title: "ResultRowIter | Rust"
slug: /rust/rust/Vector-ResultRowIter
sidebar_label: "ResultRowIter"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "一种借用迭代器，用于遍历搜索结果、混合搜索结果、查询结果或 get 结果的各行。它由对应响应中的 `rows()` 返回，并产出 `ResultRow` 值，直接读取列式结果数据中的字段值。 | Rust"
type: origin
token: shared-Vector-ResultRowIter
displayed_sidebar: rustSidebar

---

# ResultRowIter

一种借用迭代器，用于遍历搜索结果、混合搜索结果、查询结果或 get 结果的各行。它由对应响应中的 `rows()` 返回，并产出 `ResultRow` 值，直接读取列式结果数据中的字段值。

```rust
pub struct ResultRowIter<'a>
```

该迭代器实现了 `Iterator`，其 `Item = ResultRow<'a>`，并且还实现了 `ExactSizeIterator` 和 `FusedIterator`。

**方法：**

- `next()`

    返回结果中的下一个 `ResultRow`；如果所有行均已耗尽，则返回 `None`。

- `size_hint()`

    返回迭代器中剩余的行数。

### ResultRow\{#resultrow}

迭代器产出的每个元素都是一行数据的借用视图，并保留类型信息。它提供以下访问器：

- `index()` (*usize*)

    该行在其查询结果中的位置，从零开始计数。

- `element_offset()` (*Option&lt;i64&gt;*)

    匹配元素在其父级结构体数组、`ArrayOfVector` 或数组字段中的偏移量（如果存在）。

- `to_entity_row()` (*Result&lt;EntityRow&gt;*)

    将该行具化为一个具有所有权的 JSON 对象。请参见 [EntityRow](./Vector-EntityRow)。

- `get(name)` (*Result&lt;ResultValue&lt;'a&gt;&gt;*)

    指定字段的借用值，并保留类型信息；当字段类型在编译时未知时很有用。

- `is_null(name)` (*Result&lt;bool&gt;*)

    指定字段在该行中是否为 null。

- `get_bool(name)` / `get_i8(name)` / `get_i16(name)` / `get_i32(name)` / `get_i64(name)` / `get_f32(name)` / `get_f64(name)` / `get_str(name)`

    用于指定字段的类型化标量取值方法。

- `get_array_bool(name)` / `get_array_i8(name)` / `get_array_i16(name)` / `get_array_i32(name)` / `get_array_i64(name)` / `get_array_f32(name)` / `get_array_f64(name)` / `get_array_varchar(name)`

    用于指定字段的类型化数组取值方法。

- `get_struct(name)`

    返回结构体（嵌套）字段。

- `get_float_vector(name)` / `get_binary_vector(name)` / `get_float16_vector(name)` / `get_bfloat16_vector(name)` / `get_sparse_float_vector(name)` / `get_int8_vector(name)`

    用于指定字段的类型化向量取值方法。

- `get_geometry(name)`

    返回 geometry 字段。

- `get_timestamptz(name)`

    返回 timestamptz 字段。

- `get_json(name)`

    返回 JSON 字段。

## 示例\{#example}

```rust
let resp = client.search(request).await?;
for row in resp.rows()? {
    println!("hit #{}", row.index());
}
```
