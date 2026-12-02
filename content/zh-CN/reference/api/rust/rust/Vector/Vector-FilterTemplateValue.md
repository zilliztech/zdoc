---
title: "FilterTemplateValue | Rust"
slug: /rust/rust/Vector-FilterTemplateValue
sidebar_label: "FilterTemplateValue"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "该枚举表示由搜索或查询中的过滤器模板引用的带类型占位符值。 | Rust"
type: origin
token: shared-Vector-FilterTemplateValue
displayed_sidebar: rustSidebar

---

# FilterTemplateValue

该枚举表示由搜索或查询中的过滤器模板引用的带类型占位符值。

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

**常量：**

- **Bool(bool)**

    布尔模板值。

- **Int64(i64)**

    64 位整数模板值。

- **Float(f64)**

    浮点模板值。

- **String(String)**

    字符串模板值。

- **BoolArray(Vec&lt;bool&gt;)**

    布尔数组模板值。

- **Int64Array(Vec&lt;i64&gt;)**

    int64 数组模板值。

- **FloatArray(Vec&lt;f64&gt;)**

    float 数组模板值。

- **StringArray(Vec&lt;String&gt;)**

    字符串数组模板值。

- **Bytes(Vec&lt;u8&gt;)**

    原始字节模板值，用于携带客户端构建的成员资格过滤器 blob（例如 `BloomFilterBuilder` 或 `RoaringBitmapBuilder` blob）。

`FilterTemplateValue` 为每种标量类型和数组类型实现了 `From` 转换，因此可以使用 `.into()` 构造值。

## 示例\{#example}

```rust
let templates: HashMap<String, FilterTemplateValue> = HashMap::from([
    ("ids".into(), FilterTemplateValue::Int64Array(vec![1, 2, 3])),
    ("tag".into(), FilterTemplateValue::String("active".into())),
]);
```
