---
title: "CollectionSchema | Rust"
slug: /rust/rust/Collections-CollectionSchema
sidebar_label: "CollectionSchema"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "フィールド、構造体フィールド、関数を含むコレクションのスキーマ定義です。 | Rust"
type: origin
token: shared-Collections-CollectionSchema
displayed_sidebar: rustSidebar

---

# CollectionSchema

フィールド、構造体フィールド、関数を含むコレクションのスキーマ定義です。

```rust
pub struct CollectionSchema
```

**パラメーター:**

- `description: String`

    コレクションの説明です。

- `enable_dynamic_field: bool`

    動的フィールドが有効かどうかです。デフォルトは `true` です。

- `schema_version: i32`

    サーバーによって割り当てられるスキーマバージョンです。

- `fields: Vec<FieldSchema>`

    コレクションのスカラーおよびベクトルフィールドです。詳細は [FieldSchema](./Collections-FieldSchema) を参照してください。

- `struct_fields: Vec<StructFieldSchema>`

    コレクションの構造体（ネスト）フィールドです。詳細は [StructFieldSchema](./Collections-StructFieldSchema) を参照してください。

- `functions: Vec<Function>`

    コレクションの関数には、BM25 やテキスト埋め込み関数などがあります。詳細は [Function](./Function-Function) を参照してください。

- `properties: HashMap<String, String>`

    TTL 設定などのコレクションレベルのプロパティです。

- `external_source: String`

    コレクションを支える外部ソースの名前です。

- `external_spec: Option<serde_json::Value>`

    コレクションが外部ソースを基盤とする場合の外部ソース仕様です。

**メソッド:**

<NextChannel action="exclude">

- `new()` - SDK のデフォルト値で初期化された値を作成します。
- `description(value)` / `set_description(value)` / `get_description()` - 説明を設定または返します。
- `enable_dynamic_field(value)` / `set_enable_dynamic_field(value)` / `is_dynamic_field_enabled()` - 動的フィールドが有効かどうかを設定または返します。
- `get_schema_version()` - スキーマバージョンを返します。
- `fields(value)` / `set_fields(value)` / `get_fields()` - フィールドを設定または返します。
- `struct_fields(value)` / `set_struct_fields(value)` / `get_struct_fields()` - 構造体フィールドを設定または返します。
- `functions(value)` / `set_functions(value)` / `get_functions()` - 関数を設定または返します。
- `properties(value)` / `set_properties(value)` / `get_properties()` - プロパティを設定または返します。
- `add_field(field)` - 既存の値にフィールドを1つ追加します。
- `add_struct_field(field)` - 既存の値に構造体フィールドを1つ追加します。
- `add_function(function)` - 既存の値に関数を1つ追加します。
- `property(key, value)` - プロパティを1つ設定します。
- `external_source(value)` / `set_external_source(value)` / `get_external_source()` - 外部ソース名を設定または返します。
- `external_spec(value)` / `set_external_spec(value)` / `get_external_spec()` - 外部ソース仕様を設定または返します。

</NextChannel>

<NextChannel action="include">

- `new()`

    SDK のデフォルト値で初期化された値を作成します。

- `description(value)` / `set_description(value)` / `get_description()`

    説明を設定または返します。

- `enable_dynamic_field(value)` / `set_enable_dynamic_field(value)` / `is_dynamic_field_enabled()`

    動的フィールドが有効かどうかを設定または返します。

- `get_schema_version()`

    スキーマバージョンを返します。

- `fields(value)` / `set_fields(value)` / `get_fields()`

    フィールドを設定または返します。

- `struct_fields(value)` / `set_struct_fields(value)` / `get_struct_fields()`

    構造体フィールドを設定または返します。

- `functions(value)` / `set_functions(value)` / `get_functions()`

    関数を設定または返します。

- `properties(value)` / `set_properties(value)` / `get_properties()`

    プロパティを設定または返します。

- `add_field(field)`

    既存の値にフィールドを1つ追加します。

- `add_struct_field(field)`

    既存の値に構造体フィールドを1つ追加します。

- `add_function(function)`

    既存の値に関数を1つ追加します。

- `property(key, value)`

    プロパティを1つ設定します。

- `external_source(value)` / `set_external_source(value)` / `get_external_source()`

    外部ソース名を設定または返します。

- `external_spec(value)` / `set_external_spec(value)` / `get_external_spec()`

    外部ソース仕様を設定または返します。

</NextChannel>

## 例\{#example}

```rust
let schema = CollectionSchema::new()
    .description("a collection of books")
    .add_field(FieldSchema::new().name("id").data_type(DataType::Int64).primary_key(true))
    .add_field(FieldSchema::new().name("title").data_type(DataType::VarChar).max_length(256))
    .add_field(FieldSchema::new().name("embedding").data_type(DataType::FloatVector).dimension(4));

let request = CreateCollectionRequest::builder()
    .collection_name("books")
    .schema(schema)
    .build()?;
client.create_collection(request).await?;
```
