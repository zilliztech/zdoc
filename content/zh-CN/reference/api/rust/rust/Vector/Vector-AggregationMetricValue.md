---
title: "AggregationMetricValue | Rust"
slug: /rust/rust/Vector-AggregationMetricValue
sidebar_label: "AggregationMetricValue"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此枚举表示聚合桶的类型化指标结果。 | Rust"
type: origin
token: shared-Vector-AggregationMetricValue
displayed_sidebar: rustSidebar

---

# AggregationMetricValue

此枚举表示聚合桶的类型化指标结果。

```rust
pub enum AggregationMetricValue {
    Int(i64),
    Double(f64),
    String(String),
    Bool(bool),
}
```

**常量：**

- **Int(i64)**

    表示整数值。

- **Double(f64)**

    表示浮点值。

- **String(String)**

    表示字符串值。

- **Bool(bool)**

    表示布尔值。

相关的类型化聚合结果枚举包括 `AggregationBucketValue`（分组键）和 `AggregationHitFieldValue`（命中字段）。

## 示例\{#example}

```rust
match metric_value {
    AggregationMetricValue::Int(v) => println!("int: {v}"),
    AggregationMetricValue::Double(v) => println!("double: {v}"),
    AggregationMetricValue::String(v) => println!("string: {v}"),
    AggregationMetricValue::Bool(v) => println!("bool: {v}"),
    _ => println!("unsupported aggregation metric value"),
}
```
