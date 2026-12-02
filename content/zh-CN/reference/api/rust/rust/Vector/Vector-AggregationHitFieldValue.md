---
title: "AggregationHitFieldValue | Rust"
slug: /rust/rust/Vector-AggregationHitFieldValue
sidebar_label: "AggregationHitFieldValue"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此枚举表示聚合命中项的类型化字段值。 | Rust"
type: origin
token: shared-Vector-AggregationHitFieldValue
displayed_sidebar: rustSidebar

---

# AggregationHitFieldValue

此枚举表示聚合命中项的类型化字段值。

```rust
pub enum AggregationHitFieldValue {
    Int(i64),
    Bool(bool),
    Float(f32),
    Double(f64),
    String(String),
    Bytes(Vec<u8>),
}
```

**常量：**

- **Int(i64)**

    表示整数值。

- **Bool(bool)**

    表示布尔值。

- **Float(f32)**

    表示单精度浮点值。

- **Double(f64)**

    表示双精度浮点值。

- **String(String)**

    表示字符串值。

- **Bytes(Vec&lt;u8&gt;)**

    表示字节字符串值。

相关的类型化聚合结果枚举包括 `AggregationMetricValue`（指标）和 `AggregationBucketValue`（分组键）。

## 示例\{#example}

```rust
match field_value {
    AggregationHitFieldValue::Int(v) => println!("int: {v}"),
    AggregationHitFieldValue::Bool(v) => println!("bool: {v}"),
    AggregationHitFieldValue::String(v) => println!("string: {v}"),
    _ => println!("unsupported aggregation hit field value"),
}
```
