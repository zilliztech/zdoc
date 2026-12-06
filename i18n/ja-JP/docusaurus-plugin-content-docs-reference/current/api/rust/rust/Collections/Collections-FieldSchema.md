---
title: "FieldSchema | Rust"
slug: /rust/rust/Collections-FieldSchema
sidebar_label: "FieldSchema"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションのフィールドのスキーマ定義です。 | Rust"
type: origin
token: shared-Collections-FieldSchema
displayed_sidebar: rustSidebar

---

# FieldSchema

コレクションのフィールドのスキーマ定義です。

```rust
pub struct FieldSchema
```

**パラメーター：**

- `field_id: i64`

    サーバーによって割り当てられるフィールドの ID です。

- `name: String`

    フィールドの名前です。

- `description: String`

    フィールドの説明です。

- `data_type: DataType`

    フィールドのデータ型です。詳細は、[DataType](./Collections-DataType) を参照してください。

- `element_type: Option<DataType>`

    `Array` フィールドの要素データ型です。詳細は、[DataType](./Collections-DataType) を参照してください。

- `is_primary_key: bool`

    フィールドがコレクションのプライマリキーかどうかを示します。

- `auto_id: bool`

    プライマリキーの値が Milvus によって自動生成されるかどうかを示します。

- `is_partition_key: bool`

    フィールドがコレクションのパーティションキーかどうかを示します。

- `is_clustering_key: bool`

    フィールドがコレクションのクラスタリングキーかどうかを示します。

- `nullable: bool`

    フィールドが null 値を受け入れるかどうかを示します。

- `element_nullable: bool`

    フィールドの要素が null 値を受け入れるかどうかを示します。構造体配列フィールドの Array サブフィールドでサポートされています。これにより、内部配列の個々の値を null にできます。それ自体が配列である構造体サブフィールドでは、内部値に `element_nullable` を使用し、配列全体に `nullable` を使用します。

- `is_dynamic: bool`

    フィールドが動的（未定義）フィールドかどうかを示します。

- `is_function_output: bool`

    フィールドがコレクション関数の出力かどうかを示します。

- `default_value: Option<DefaultValue>`

    このフィールドを含めずに行を挿入するときに使用されるデフォルト値です。

- `type_params: HashMap<String, String>`

    フィールドレベルの型パラメーターです。たとえば、`max_length`、`dimension`、`max_capacity` などがあります。

- `index_params: HashMap<String, String>`

    フィールドレベルのインデックスパラメーターです。たとえば、`index_type`、`metric_type` などがあります。

- `external_field: String`

    フィールドが外部ソースに基づく場合に使用される外部フィールド名です。

**メソッド：**

<NextChannel action="exclude">

- `new()` - SDK のデフォルト値で初期化された値を作成します。
- `name(value)` / `set_name(value)` / `get_name()` - フィールド名を設定または返します。
- `description(value)` / `set_description(value)` / `get_description()` - 説明を設定または返します。
- `data_type(value)` / `set_data_type(value)` / `get_data_type()` - データ型を設定または返します。
- `element_type(value)` / `set_element_type(value)` / `get_element_type()` - 要素型を設定または返します。
- `primary_key(value)` / `set_primary_key(value)` / `is_primary_key()` - フィールドがプライマリキーかどうかを設定または返します。
- `auto_id(value)` / `set_auto_id(value)` / `is_auto_id()` - プライマリキーが自動生成されるかどうかを設定または返します。
- `partition_key(value)` / `set_partition_key(value)` / `is_partition_key()` - フィールドがパーティションキーかどうかを設定または返します。
- `clustering_key(value)` / `set_clustering_key(value)` / `is_clustering_key()` - フィールドがクラスタリングキーかどうかを設定または返します。
- `nullable(value)` / `set_nullable(value)` / `is_nullable()` - フィールドが null 値を受け入れるかどうかを設定または返します。
- `element_nullable(value)` / `set_element_nullable(value)` / `is_element_nullable()` - フィールドの要素が null 値を受け入れるかどうかを設定または返します。
- `default_value(value)` / `set_default_value(value)` / `get_default_value()` - デフォルト値を設定または返します。
- `type_params(value)` / `set_type_params(value)` / `get_type_params()` - 型パラメーターを設定または返します。
- `index_params(value)` / `set_index_params(value)` / `get_index_params()` - インデックスパラメーターを設定または返します。
- `external_field(value)` / `set_external_field(value)` / `get_external_field()` - 外部フィールド名を設定または返します。
- `get_field_id()` - フィールド ID を返します。
- `is_dynamic()` - フィールドが動的かどうかを返します。
- `is_function_output()` - フィールドが関数の出力かどうかを返します。
- `dimension(value)` / `set_dimension(value)` / `get_dimension()` - ベクトルの次元を設定または返します。
- `max_length(value)` / `set_max_length(value)` / `get_max_length()` - `VarChar` フィールドの最大長を設定または返します。
- `max_capacity(value)` / `set_max_capacity(value)` / `get_max_capacity()` - `Array` フィールドの最大容量を設定または返します。
- `enable_analyzer(value)` / `set_enable_analyzer(value)` / `is_analyzer_enabled()` - アナライザーが有効かどうかを設定または返します。
- `enable_match(value)` / `set_enable_match(value)` / `is_match_enabled()` - BM25 マッチが有効かどうかを設定または返します。
- `analyzer_params(value)` / `set_analyzer_params(value)` / `get_analyzer_params()` - アナライザーパラメーターを設定または返します。
- `multi_analyzer_params(value)` / `set_multi_analyzer_params(value)` / `get_multi_analyzer_params()` - マルチアナライザーパラメーターを設定または返します。
- `type_param(key, value)` - 型パラメーターを1つ設定します。
- `index_param(key, value)` - インデックスパラメーターを1つ設定します。

</NextChannel>

<NextChannel action="include">

- `new()`

    SDK のデフォルト値で初期化された値を作成します。

- `name(value)` / `set_name(value)` / `get_name()`

    フィールド名を設定または返します。

- `description(value)` / `set_description(value)` / `get_description()`

    説明を設定または返します。

- `data_type(value)` / `set_data_type(value)` / `get_data_type()`

    データ型を設定または返します。

- `element_type(value)` / `set_element_type(value)` / `get_element_type()`

    要素型を設定または返します。

- `primary_key(value)` / `set_primary_key(value)` / `is_primary_key()`

    フィールドがプライマリキーかどうかを設定または返します。

- `auto_id(value)` / `set_auto_id(value)` / `is_auto_id()`

    プライマリキーが自動生成されるかどうかを設定または返します。

- `partition_key(value)` / `set_partition_key(value)` / `is_partition_key()`

    フィールドがパーティションキーかどうかを設定または返します。

- `clustering_key(value)` / `set_clustering_key(value)` / `is_clustering_key()`

    フィールドがクラスタリングキーかどうかを設定または返します。

- `nullable(value)` / `set_nullable(value)` / `is_nullable()`

    フィールドが null 値を受け入れるかどうかを設定または返します。

- `element_nullable(value)` / `set_element_nullable(value)` / `is_element_nullable()`

    フィールドの要素が null 値を受け入れるかどうかを設定または返します。

- `default_value(value)` / `set_default_value(value)` / `get_default_value()`

    デフォルト値を設定または返します。

- `type_params(value)` / `set_type_params(value)` / `get_type_params()`

    型パラメーターを設定または返します。

- `index_params(value)` / `set_index_params(value)` / `get_index_params()`

    インデックスパラメーターを設定または返します。

- `external_field(value)` / `set_external_field(value)` / `get_external_field()`

    外部フィールド名を設定または返します。

- `get_field_id()`

    フィールド ID を返します。

- `is_dynamic()`

    フィールドが動的かどうかを返します。

- `is_function_output()`

    フィールドが関数の出力かどうかを返します。

- `dimension(value)` / `set_dimension(value)` / `get_dimension()`

    ベクトルの次元を設定または返します。

- `max_length(value)` / `set_max_length(value)` / `get_max_length()`

    `VarChar` フィールドの最大長を設定または返します。

- `max_capacity(value)` / `set_max_capacity(value)` / `get_max_capacity()`

    `Array` フィールドの最大容量を設定または返します。

- `enable_analyzer(value)` / `set_enable_analyzer(value)` / `is_analyzer_enabled()`

    アナライザーが有効かどうかを設定または返します。

- `enable_match(value)` / `set_enable_match(value)` / `is_match_enabled()`

    BM25 マッチが有効かどうかを設定または返します。

- `analyzer_params(value)` / `set_analyzer_params(value)` / `get_analyzer_params()`

    アナライザーパラメーターを設定または返します。

- `multi_analyzer_params(value)` / `set_multi_analyzer_params(value)` / `get_multi_analyzer_params()`

    マルチアナライザーパラメーターを設定または返します。

- `type_param(key, value)`

    型パラメーターを1つ設定します。

- `index_param(key, value)`

    インデックスパラメーターを1つ設定します。

</NextChannel>

## 例\{#example}

```rust
let field = FieldSchema::new()
    .name("id")
    .data_type(DataType::Int64)
    .primary_key(true)
    .auto_id(true);

let schema = CollectionSchema::new()
    .add_field(field)
    .add_field(
        FieldSchema::new()
            .name("embedding")
            .data_type(DataType::FloatVector)
            .dimension(4),
    )
    .add_field(
        FieldSchema::new()
            .name("tags")
            .data_type(DataType::Array)
            .element_type(DataType::VarChar)
            .max_capacity(8)
            .max_length(16)
            .nullable(true)
            .element_nullable(true),
    );

let request = CreateCollectionRequest::builder()
    .collection_name("books")
    .schema(schema)
    .build()?;
client.create_collection(request).await?;
```
