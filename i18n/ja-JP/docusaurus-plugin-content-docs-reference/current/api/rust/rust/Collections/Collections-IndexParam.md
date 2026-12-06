---
title: "IndexParam | Rust"
slug: /rust/rust/Collections-IndexParam
sidebar_label: "IndexParam"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この構造体は、フィールドのインデックスを作成するために使用するパラメーターを保持します。 | Rust"
type: origin
token: shared-Collections-IndexParam
displayed_sidebar: rustSidebar

---

# IndexParam

この構造体は、フィールドのインデックスを作成するために使用するパラメーターを保持します。

```rust
pub struct IndexParam
```

**パラメーター:**

- `field_name: String`

    インデックスを作成するフィールドの名前です。

- `index_name: String`

    インデックスの名前です。

- `index_type: IndexType`

    使用するインデックスの実装です。デフォルトは `IndexType::Invalid` です。詳細は [IndexType](./Management-IndexType) を参照してください。

- `metric_type: Option<MetricType>`

    インデックスの距離または類似度メトリクスです。詳細は [MetricType](./Management-MetricType) を参照してください。

- `extra_params: HashMap<String, String>`

    HNSW の `M` や `efConstruction` など、追加のインデックスパラメーターです。

**メソッド:**

<NextChannel action="exclude">

- `new()` - SDK のデフォルト値で初期化された値を作成します。
- `field_name(value)` / `set_field_name(value)` / `get_field_name()` - フィールド名を設定または返します。
- `index_name(value)` / `set_index_name(value)` / `get_index_name()` - インデックス名を設定または返します。
- `index_type(value)` / `set_index_type(value)` / `get_index_type()` - インデックスタイプを設定または返します。
- `metric_type(value)` / `set_metric_type(value)` / `get_metric_type()` - メトリクスタイプを設定または返します。
- `extra_params(value)` / `set_extra_params(value)` / `get_extra_params()` - 追加パラメーターを設定または返します。

</NextChannel>

<NextChannel action="include">

- `new()`

    SDK のデフォルト値で初期化された値を作成します。

- `field_name(value)` / `set_field_name(value)` / `get_field_name()`

    フィールド名を設定または返します。

- `index_name(value)` / `set_index_name(value)` / `get_index_name()`

    インデックス名を設定または返します。

- `index_type(value)` / `set_index_type(value)` / `get_index_type()`

    インデックスタイプを設定または返します。

- `metric_type(value)` / `set_metric_type(value)` / `get_metric_type()`

    メトリクスタイプを設定または返します。

- `extra_params(value)` / `set_extra_params(value)` / `get_extra_params()`

    追加パラメーターを設定または返します。

</NextChannel>

## 例\{#example}

```rust
let index = IndexParam::new()
    .field_name("embedding")
    .index_type(IndexType::Hnsw)
    .metric_type(MetricType::Cosine)
    .extra_params(HashMap::from([("M".to_owned(), "16".to_owned())]));

let request = CreateIndexRequest::builder()
    .collection_name("books")
    .index_params(vec![index])
    .build()?;
client.create_index(request).await?;
```
