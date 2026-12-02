---
title: "AggregationMetricValue | Rust"
slug: /rust/rust/Vector-AggregationMetricValue
sidebar_label: "AggregationMetricValue"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この enum は、集約バケットの型付きメトリクス結果を表します。 | Rust"
type: origin
token: shared-Vector-AggregationMetricValue
displayed_sidebar: rustSidebar

---

# AggregationMetricValue

この enum は、集約バケットの型付きメトリクス結果を表します。

```rust
pub enum AggregationMetricValue {
    Int(i64),
    Double(f64),
    String(String),
    Bool(bool),
}
```

**定数：**

- **Int(i64)**

    整数値を表します。

- **Double(f64)**

    浮動小数点値を表します。

- **String(String)**

    文字列値を表します。

- **Bool(bool)**

    ブール値を表します。

関連する型付き集約結果の enum には、`AggregationBucketValue`（グループ化キー）と `AggregationHitFieldValue`（ヒットフィールド）が含まれます。

## 例\{#example}

```rust
match metric_value {
    AggregationMetricValue::Int(v) => println!("int: {v}"),
    AggregationMetricValue::Double(v) => println!("double: {v}"),
    AggregationMetricValue::String(v) => println!("string: {v}"),
    AggregationMetricValue::Bool(v) => println!("bool: {v}"),
    _ => println!("unsupported aggregation metric value"),
}
```
