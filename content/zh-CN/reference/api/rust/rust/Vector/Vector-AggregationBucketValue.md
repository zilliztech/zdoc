---
title: "AggregationBucketValue | Rust"
slug: /rust/rust/Vector-AggregationBucketValue
sidebar_label: "AggregationBucketValue"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此枚举表示聚合桶的类型化分组键值。 | Rust"
type: origin
token: shared-Vector-AggregationBucketValue
displayed_sidebar: rustSidebar

---

# AggregationBucketValue

此枚举表示聚合桶的类型化分组键值。

```rust
pub enum AggregationBucketValue {
    Int(i64),
    String(String),
    Bool(bool),
}
```

**常量：**

- **Int(i64)**

    表示整数值。

- **String(String)**

    表示字符串值。

- **Bool(bool)**

    表示布尔值。

相关的类型化聚合结果枚举包括 `AggregationMetricValue`（指标）和 `AggregationHitFieldValue`（命中字段）。

## 示例\{#example}

```rust
match bucket_value {
    AggregationBucketValue::Int(v) => println!("int: {v}"),
    AggregationBucketValue::String(v) => println!("string: {v}"),
    AggregationBucketValue::Bool(v) => println!("bool: {v}"),
    _ => println!("unsupported aggregation bucket value"),
}
```
