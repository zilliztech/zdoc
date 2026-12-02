---
title: "alter_collection_field_properties() | Rust"
slug: /rust/rust/Collections-alter_collection_field_properties
sidebar_label: "alter_collection_field_properties()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクション内のフィールドのプロパティを変更します。 | Rust"
type: origin
token: shared-Collections-alter_collection_field_properties
displayed_sidebar: rustSidebar

---

# alter_collection_field_properties()

コレクション内のフィールドのプロパティを変更します。

```rust
pub async fn alter_collection_field_properties(&self, request: AlterCollectionFieldPropertiesRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = AlterCollectionFieldPropertiesRequest::builder()
    .collection_name("books")
    .field_name("vector")
    .property("mmap.enabled", "true")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合は、デフォルトのデータベースを使用します。

- `collection_name: String`

    フィールドを所有するコレクションの名前です。必須です。

- `field_name: String`

    変更するフィールドの名前です。必須です。

- `properties: HashMap<String, String>`

    フィールドに設定または更新するプロパティです。少なくとも 1つのプロパティが必要です。追加するには `property()` を使用します。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功した場合は、空の結果を返します。失敗した場合は、`Error` を返します。

## 例\{#example}

```rust
let request = AlterCollectionFieldPropertiesRequest::builder()
    .collection_name("books")
    .field_name("vector")
    .property("mmap.enabled", "true")
    .build()?;
client.alter_collection_field_properties(request).await?;
```
