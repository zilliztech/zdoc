---
title: "StructFieldSchema | Rust"
slug: /rust/rust/Collections-StructFieldSchema
sidebar_label: "StructFieldSchema"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "構造体（ネスト）コレクションフィールドのスキーマ定義で、`FieldSchema` エントリとして定義されるサブフィールドを含みます。 | Rust"
type: origin
token: shared-Collections-StructFieldSchema
displayed_sidebar: rustSidebar

---

# StructFieldSchema

`FieldSchema` エントリとして定義されたサブフィールドを含む、構造体（ネスト）コレクションフィールドのスキーマ定義です。

```rust
pub struct StructFieldSchema
```

**パラメーター：**

<NextChannel action="exclude">

- `name: String`

    構造体フィールドの名前です。

- `description: String`

    構造体フィールドの説明です。

- `max_capacity: u32`

    構造体フィールドが保持できるサブフィールドの最大数です。

- `fields: Vec<FieldSchema>`

    構造体のサブフィールドです。詳細は、[FieldSchema](./Collections-FieldSchema) を参照してください。サブフィールド自体を `Array` フィールドにすることもでき、その場合は `element_nullable(true)` を設定して内部の null 値を許可できます。

- `nullable: bool`

    構造体フィールドが null 値を受け入れるかどうかです。

- `type_params: HashMap<String, String>`

    `mmap.enabled` や `warmup` などの構造体レベルの型パラメーターです。

</NextChannel>

<NextChannel action="include">

- `name: String`

    構造体フィールドの名前です。

- `description: String`

    構造体フィールドの説明です。

- `max_capacity: u32`

    構造体フィールドが保持できるサブフィールドの最大数です。

- `fields: Vec<FieldSchema>`

    構造体のサブフィールドです。詳細は、[FieldSchema](./Collections-FieldSchema) を参照してください。サブフィールド自体を `Array` フィールドにすることもでき、その場合は `element_nullable(true)` を設定して内部の null 値を許可できます。

- `nullable: bool`

    構造体フィールドが null 値を受け入れるかどうかです。

- `type_params: HashMap<String, String>`

    `mmap.enabled` や `warmup` などの構造体レベルの型パラメーターです。

- `external_field: String`

    外部フィールドのマッピング名です。外部コレクションでは、構造体フィールドを外部データソース内の名前付きソース Struct 列にマッピングし、サーバーはその列内で各サブフィールドの名前を照合します。未設定の場合は空です。

</NextChannel>

**メソッド：**

<NextChannel action="exclude">

- `new()` - SDK のデフォルト値で初期化された値を作成します。
- `name(value)` / `set_name(value)` / `get_name()` - 構造体フィールド名を設定または返します。
- `description(value)` / `set_description(value)` / `get_description()` - 説明を設定または返します。
- `max_capacity(value)` / `set_max_capacity(value)` / `get_max_capacity()` - 最大容量を設定または返します。
- `fields(value)` / `set_fields(value)` / `get_fields()` - サブフィールドを設定または返します。
- `add_field(field)` - 既存の値にサブフィールドを1つ追加します。
- `nullable(value)` / `set_nullable(value)` / `is_nullable()` - 構造体フィールドが null 値を受け入れるかどうかを設定または返します。
- `type_params(value)` / `set_type_params(value)` / `get_type_params()` - 型パラメーターを設定または返します。
- `type_param(key, value)` - 型パラメーターを1つ設定します。

</NextChannel>

<NextChannel action="include">

- `new()` - SDK のデフォルト値で初期化された値を作成します。
- `name(value)` / `set_name(value)` / `get_name()` - 構造体フィールド名を設定または返します。
- `description(value)` / `set_description(value)` / `get_description()` - 説明を設定または返します。
- `max_capacity(value)` / `set_max_capacity(value)` / `get_max_capacity()` - 最大容量を設定または返します。
- `fields(value)` / `set_fields(value)` / `get_fields()` - サブフィールドを設定または返します。
- `add_field(field)` - 既存の値にサブフィールドを1つ追加します。
- `nullable(value)` / `set_nullable(value)` / `is_nullable()` - 構造体フィールドが null 値を受け入れるかどうかを設定または返します。
- `type_params(value)` / `set_type_params(value)` / `get_type_params()` - 型パラメーターを設定または返します。
- `type_param(key, value)` - 型パラメーターを1つ設定します。
- `external_field(value)` / `set_external_field(value)` / `get_external_field()` - 外部フィールドのマッピング名を設定または返します。

</NextChannel>

## 例\{#example}

```rust
let struct_field = StructFieldSchema::new()
    .name("address")
    .add_field(FieldSchema::new().name("city").data_type(DataType::VarChar).max_length(128))
    .add_field(FieldSchema::new().name("zip").data_type(DataType::Int64))
    .add_field(
        FieldSchema::new()
            .name("tags")
            .data_type(DataType::Array)
            .element_type(DataType::VarChar)
            .max_capacity(8)
            .element_nullable(true),
    )
    .type_param("mmap.enabled", "true");

let schema = CollectionSchema::new()
    .add_field(FieldSchema::new().name("id").data_type(DataType::Int64).primary_key(true))
    .add_struct_field(struct_field);

let request = CreateCollectionRequest::builder()
    .collection_name("books")
    .schema(schema)
    .build()?;
client.create_collection(request).await?;
```
