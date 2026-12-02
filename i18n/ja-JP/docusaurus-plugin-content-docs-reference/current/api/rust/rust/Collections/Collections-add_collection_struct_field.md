---
title: "add_collection_struct_field() | Rust"
slug: /rust/rust/Collections-add_collection_struct_field
sidebar_label: "add_collection_struct_field()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "既存のコレクションに構造体（構造体の配列）フィールドを追加します。 | Rust"
type: origin
token: shared-Collections-add_collection_struct_field
displayed_sidebar: rustSidebar

---

# add_collection_struct_field()

既存のコレクションに構造体（構造体の配列）フィールドを追加します。

```rust
pub async fn add_collection_struct_field(&self, request: AddCollectionStructFieldRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = AddCollectionStructFieldRequest::builder()
    .collection_name("books")
    .struct_field(
        StructFieldSchema::new()
            .name("events")
            .max_capacity(16)
            .nullable(true)
            .type_param("mmap.enabled", "true")
            .add_field(
                FieldSchema::new()
                    .name("embedding")
                    .data_type(DataType::FloatVector)
                    .dimension(128),
            ),
    )
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合は、デフォルトデータベースを使用します。

- `collection_name: String`

    変更するコレクションの名前です。必須です。

- `struct_field: Option<StructFieldSchema>`

    新しい構造体フィールドを記述する [StructFieldSchema](./Collections-StructFieldSchema) です。既存のコレクションに構造体フィールドを追加するには、`nullable(true)` が必要です。必須です。

    構造体フィールドでは、`mmap.enabled` や `warmup` など、`type_param()` を使用した型パラメーターも受け付けます。`type_params()` を使用してマップを指定した場合、既存のキーは保持されます。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功を示す空の結果を返します。失敗した場合は `Error` を返します。

## 例\{#example}

```rust
let request = AddCollectionStructFieldRequest::builder()
    .collection_name("books")
    .struct_field(
        StructFieldSchema::new()
            .name("events")
            .max_capacity(16)
            .nullable(true)
            .type_param("mmap.enabled", "true")
            .add_field(
                FieldSchema::new()
                    .name("embedding")
                    .data_type(DataType::FloatVector)
                    .dimension(128),
            ),
    )
    .build()?;
client.add_collection_struct_field(request).await?;
```
