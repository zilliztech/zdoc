---
title: "AggregationMetricValue | Rust"
slug: /rust/rust/Vector-AggregationMetricValue
sidebar_label: "AggregationMetricValue"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This enum represents a typed metric result of an aggregation bucket. | Rust"
type: origin
token: shared-Vector-AggregationMetricValue
displayed_sidebar: rustSidebar

---

# AggregationMetricValue

This enum represents a typed metric result of an aggregation bucket.

```rust
pub enum AggregationMetricValue {
    Int(i64),
    Double(f64),
    String(String),
    Bool(bool),
}
```

**Constants:**

- **Int(i64)**

    Represents an integer value.

- **Double(f64)**

    Represents a floating-point value.

- **String(String)**

    Represents a string value.

- **Bool(bool)**

    Represents a boolean value.

Related typed aggregation result enums include `AggregationBucketValue` (grouping keys) and `AggregationHitFieldValue` (hit fields).

## Example\{#example}

```rust
match metric_value {
    AggregationMetricValue::Int(v) => println!("int: {v}"),
    AggregationMetricValue::Double(v) => println!("double: {v}"),
    AggregationMetricValue::String(v) => println!("string: {v}"),
    AggregationMetricValue::Bool(v) => println!("bool: {v}"),
    _ => println!("unsupported aggregation metric value"),
}
```
