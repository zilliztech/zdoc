---
title: "add_collection_field() | Rust"
slug: /rust/rust/Collections-add_collection_field
sidebar_label: "add_collection_field()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "既存のコレクションにフィールドを追加します。 | Rust"
type: origin
token: shared-Collections-add_collection_field
displayed_sidebar: rustSidebar

---

# add_collection_field()

既存のコレクションにフィールドを追加します。

```rust
pub async fn add_collection_field(&self, request: AddCollectionFieldRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = AddCollectionFieldRequest::builder()
    .collection_name("books")
    .field(
        FieldSchema::new()
            .name("vector")
            .data_type(DataType::FloatVector)
            .dimension(128)
            .nullable(true),
    )
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトデータベースが使用されます。

- `collection_name: String`

    変更するコレクションの名前です。必須です。

- `field: Option<FieldSchema>`

    新しいフィールドを記述する `FieldSchema` です。既存のコレクションに追加するベクトルフィールドには `nullable(true)` が必要です。必須です。[FieldSchema](./Collections-FieldSchema) を参照してください。

    struct サブフィールドは、フィールド名に角括弧で囲んだ `struct[sub]` パスを指定して追加します（例：`clips[note]`）。親 struct と子は C スタイルの識別子である必要があります。ネストされた Array サブフィールドでは `element_type` を設定し、必要に応じて `element_nullable(true)` を設定できます。pymilvus と同様に、サブフィールドの追加では従来の add-field RPC にフォールバックすることはありません。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功を示す空の結果を返します。失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = AddCollectionFieldRequest::builder()
    .collection_name("books")
    .field(
        FieldSchema::new()
            .name("vector")
            .data_type(DataType::FloatVector)
            .dimension(128)
            .nullable(true),
    )
    .build()?;
client.add_collection_field(request).await?;

let sub_field = AddCollectionFieldRequest::builder()
    .collection_name("books")
    .field(
        FieldSchema::new()
            .name("clips[note]")
            .data_type(DataType::VarChar)
            .max_length(64)
            .nullable(true),
    )
    .build()?;
client.add_collection_field(sub_field).await?;
```
