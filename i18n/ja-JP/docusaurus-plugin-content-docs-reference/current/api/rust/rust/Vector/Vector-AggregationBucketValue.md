---
title: "AggregationBucketValue | Rust"
slug: /rust/rust/Vector-AggregationBucketValue
sidebar_label: "AggregationBucketValue"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この enum は、集約バケットの型付きグループ化キー値を表します。 | Rust"
type: origin
token: shared-Vector-AggregationBucketValue
displayed_sidebar: rustSidebar

---

# AggregationBucketValue

この enum は、集約バケットの型付きグループ化キー値を表します。

```rust
pub enum AggregationBucketValue {
    Int(i64),
    String(String),
    Bool(bool),
}
```

**定数：**

- **Int(i64)**

    整数値を表します。

- **String(String)**

    文字列値を表します。

- **Bool(bool)**

    ブール値を表します。

関連する型付き集約結果の enum には、`AggregationMetricValue`（メトリクス）と `AggregationHitFieldValue`（ヒットフィールド）が含まれます。

## 例\{#example}

```rust
match bucket_value {
    AggregationBucketValue::Int(v) => println!("int: {v}"),
    AggregationBucketValue::String(v) => println!("string: {v}"),
    AggregationBucketValue::Bool(v) => println!("bool: {v}"),
    _ => println!("unsupported aggregation bucket value"),
}
```
