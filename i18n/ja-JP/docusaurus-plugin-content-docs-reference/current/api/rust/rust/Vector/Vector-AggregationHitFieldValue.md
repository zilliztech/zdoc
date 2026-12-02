---
title: "AggregationHitFieldValue | Rust"
slug: /rust/rust/Vector-AggregationHitFieldValue
sidebar_label: "AggregationHitFieldValue"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この enum は、集約ヒットの型付きフィールド値を表します。 | Rust"
type: origin
token: shared-Vector-AggregationHitFieldValue
displayed_sidebar: rustSidebar

---

# AggregationHitFieldValue

この enum は、集約ヒットの型付きフィールド値を表します。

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

**定数：**

- **Int(i64)**

    整数値を表します。

- **Bool(bool)**

    ブール値を表します。

- **Float(f32)**

    単精度浮動小数点値を表します。

- **Double(f64)**

    倍精度浮動小数点値を表します。

- **String(String)**

    文字列値を表します。

- **Bytes(Vec&lt;u8&gt;)**

    バイト文字列値を表します。

関連する型付き集約結果の enum には、`AggregationMetricValue`（メトリクス）と `AggregationBucketValue`（グループ化キー）が含まれます。

## 例\{#example}

```rust
match field_value {
    AggregationHitFieldValue::Int(v) => println!("int: {v}"),
    AggregationHitFieldValue::Bool(v) => println!("bool: {v}"),
    AggregationHitFieldValue::String(v) => println!("string: {v}"),
    _ => println!("unsupported aggregation hit field value"),
}
```
