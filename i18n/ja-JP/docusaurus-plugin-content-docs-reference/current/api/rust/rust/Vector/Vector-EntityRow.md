---
title: "EntityRow | Rust"
slug: /rust/rust/Vector-EntityRow
sidebar_label: "EntityRow"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この型エイリアスは、エンティティデータの 1 行を、フィールド名から値への JSON マップとして表します。 | Rust"
type: origin
token: shared-Vector-EntityRow
displayed_sidebar: rustSidebar

---

# EntityRow

この型エイリアスは、エンティティデータの 1 行を、フィールド名から値への JSON マップとして表します。

```rust
pub type EntityRow = serde_json::Map<String, serde_json::Value>;
```

## 例\{#example}

```rust
let rows: Vec<EntityRow> = vec![serde_json::json!({
    "id": 1,
    "title": "book title",
    "embedding": [0.1, 0.2, 0.3, 0.4],
}).as_object().unwrap().clone()];
```
