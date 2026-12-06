---
title: "CollectionDesc | Rust"
slug: /rust/rust/Collections-CollectionDesc
sidebar_label: "CollectionDesc"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この構造体は、コレクションの describe 操作で返されるコレクションのスキーマとメタデータを表します。 | Rust"
type: origin
token: shared-Collections-CollectionDesc
displayed_sidebar: rustSidebar

---

# CollectionDesc

この構造体は、コレクションの describe 操作で返されるコレクションのスキーマとメタデータを表します。

```rust
pub struct CollectionDesc
```

**パラメーター:**

- `database_name: String`

    コレクションを保持するデータベースの名前です。

- `collection_name: String`

    コレクションの名前です。

- `description: String`

    コレクションの説明です。

- `num_partitions: i64`

    コレクション内のパーティション数です。

- `field_names: Vec<String>`

    コレクションスキーマ内のすべてのフィールドの名前です。

- `vector_field_names: Vec<String>`

    コレクションスキーマ内のすべてのベクトルフィールドの名前です。

- `primary_field_name: String`

    プライマリキーフィールドの名前です。

- `enable_dynamic_field: bool`

    動的フィールドが有効かどうかです。デフォルトは `true` です。

- `auto_id: bool`

    プライマリキーが自動生成されるかどうかです。デフォルトは `false` です。

- `num_shards: i64`

    シャード数です。デフォルトは `1` です。

- `schema: CollectionSchema`

    コレクションスキーマです。[CollectionSchema](./Collections-CollectionSchema) を参照してください。

- `collection_id: i64`

    コレクションの ID です。

- `aliases: Vec<String>`

    コレクションのエイリアスです。

- `created_time: u64`

    コレクションの作成タイムスタンプです。

- `created_utc_time: u64`

    コレクションの UTC 作成タイムスタンプです。

- `update_time: u64`

    コレクションの最終更新タイムスタンプです。

- `consistency_level: ConsistencyLevel`

    コレクションのデフォルトの整合性レベルです。[ConsistencyLevel](./Collections-ConsistencyLevel) を参照してください。

- `properties: HashMap<String, String>`

    コレクションのプロパティです。

**メソッド:**

<NextChannel action="exclude">

- `new()` - SDK のデフォルト値で初期化された値を作成します。
- `database_name(value)` / `set_database_name(value)` / `get_database_name()` - データベース名を設定または返します。
- `collection_name(value)` / `set_collection_name(value)` / `get_collection_name()` - コレクション名を設定または返します。
- `description(value)` / `set_description(value)` / `get_description()` - 説明を設定または返します。
- `num_partitions(value)` / `set_num_partitions(value)` / `get_num_partitions()` - パーティション数を設定または返します。
- `field_names(value)` / `set_field_names(value)` / `get_field_names()` - フィールド名を設定または返します。
- `add_field_name(value)` - フィールド名を追加します。
- `vector_field_names(value)` / `set_vector_field_names(value)` / `get_vector_field_names()` - ベクトルフィールド名を設定または返します。
- `add_vector_field_name(value)` - ベクトルフィールド名を追加します。
- `primary_field_name(value)` / `set_primary_field_name(value)` / `get_primary_field_name()` - プライマリフィールド名を設定または返します。
- `enable_dynamic_field(value)` / `set_enable_dynamic_field(value)` / `is_dynamic_field_enabled()` - 動的フィールドが有効かどうかを設定または返します。
- `auto_id(value)` / `set_auto_id(value)` / `get_auto_id()` - プライマリキーが自動生成されるかどうかを設定または返します。
- `num_shards(value)` / `set_num_shards(value)` / `get_num_shards()` - シャード数を設定または返します。
- `schema(value)` / `set_schema(value)` / `get_schema()` - コレクションスキーマを設定または返します。
- `collection_id(value)` / `set_collection_id(value)` / `get_collection_id()` - コレクション ID を設定または返します。
- `aliases(value)` / `set_aliases(value)` / `get_aliases()` - エイリアスを設定または返します。
- `add_alias(value)` - エイリアスを追加します。
- `created_time(value)` / `set_created_time(value)` / `get_created_time()` - 作成タイムスタンプを設定または返します。
- `created_utc_time(value)` / `set_created_utc_time(value)` / `get_created_utc_time()` - UTC 作成タイムスタンプを設定または返します。
- `update_time(value)` / `set_update_time(value)` / `get_update_time()` - 更新タイムスタンプを設定または返します。
- `consistency_level(value)` / `set_consistency_level(value)` / `get_consistency_level()` - 整合性レベルを設定または返します。
- `consistency_level_name()` - 整合性レベルを文字列として返します。
- `properties(value)` / `set_properties(value)` / `get_properties()` - プロパティを設定または返します。
- `get_external_source()` - 基になるスキーマの外部ソースを返します。
- `get_external_spec()` - 基になるスキーマの外部仕様を返します。

</NextChannel>

<NextChannel action="include">

- `new()`

    SDK のデフォルト値で初期化された値を作成します。

- `database_name(value)` / `set_database_name(value)` / `get_database_name()`

    データベース名を設定または返します。

- `collection_name(value)` / `set_collection_name(value)` / `get_collection_name()`

    コレクション名を設定または返します。

- `description(value)` / `set_description(value)` / `get_description()`

    説明を設定または返します。

- `num_partitions(value)` / `set_num_partitions(value)` / `get_num_partitions()`

    パーティション数を設定または返します。

- `field_names(value)` / `set_field_names(value)` / `get_field_names()`

    フィールド名を設定または返します。

- `add_field_name(value)`

    フィールド名を追加します。

- `vector_field_names(value)` / `set_vector_field_names(value)` / `get_vector_field_names()`

    ベクトルフィールド名を設定または返します。

- `add_vector_field_name(value)`

    ベクトルフィールド名を追加します。

- `primary_field_name(value)` / `set_primary_field_name(value)` / `get_primary_field_name()`

    プライマリフィールド名を設定または返します。

- `enable_dynamic_field(value)` / `set_enable_dynamic_field(value)` / `is_dynamic_field_enabled()`

    動的フィールドが有効かどうかを設定または返します。

- `auto_id(value)` / `set_auto_id(value)` / `get_auto_id()`

    プライマリキーが自動生成されるかどうかを設定または返します。

- `num_shards(value)` / `set_num_shards(value)` / `get_num_shards()`

    シャード数を設定または返します。

- `schema(value)` / `set_schema(value)` / `get_schema()`

    コレクションスキーマを設定または返します。

- `collection_id(value)` / `set_collection_id(value)` / `get_collection_id()`

    コレクション ID を設定または返します。

- `aliases(value)` / `set_aliases(value)` / `get_aliases()`

    エイリアスを設定または返します。

- `add_alias(value)`

    エイリアスを追加します。

- `created_time(value)` / `set_created_time(value)` / `get_created_time()`

    作成タイムスタンプを設定または返します。

- `created_utc_time(value)` / `set_created_utc_time(value)` / `get_created_utc_time()`

    UTC 作成タイムスタンプを設定または返します。

- `update_time(value)` / `set_update_time(value)` / `get_update_time()`

    更新タイムスタンプを設定または返します。

- `consistency_level(value)` / `set_consistency_level(value)` / `get_consistency_level()`

    整合性レベルを設定または返します。

- `consistency_level_name()`

    整合性レベルを文字列として返します。

- `properties(value)` / `set_properties(value)` / `get_properties()`

    プロパティを設定または返します。

- `get_external_source()`

    基になるスキーマの外部ソースを返します。

- `get_external_spec()`

    基になるスキーマの外部仕様を返します。

</NextChannel>

## 例\{#example}

```rust
let request = DescribeCollectionRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.describe_collection(request).await?;
let desc = resp.description();
println!("{}", desc.get_collection_name());
```
