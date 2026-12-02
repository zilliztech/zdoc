---
title: "drop_collection_field_properties() | Rust"
slug: /rust/rust/Collections-drop_collection_field_properties
sidebar_label: "drop_collection_field_properties()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクション内のフィールドからプロパティを削除します。 | Rust"
type: origin
token: shared-Collections-drop_collection_field_properties
displayed_sidebar: rustSidebar

---

# drop_collection_field_properties()

コレクション内のフィールドからプロパティを削除します。

```rust
pub async fn drop_collection_field_properties(&self, request: DropCollectionFieldPropertiesRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = DropCollectionFieldPropertiesRequest::builder()
    .collection_name("books")
    .field_name("vector")
    .property_key("mmap.enabled")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトのデータベースを使用します。

- `collection_name: String`

    フィールドを所有するコレクションの名前です。必須です。

- `field_name: String`

    変更するフィールドの名前です。必須です。

- `property_keys: HashSet<String>`

    フィールドから削除するプロパティのキーです。少なくとも 1 つのキーが必要です。キーを追加するには `property_key()` を使用します。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功を示す空の結果を返します。失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = DropCollectionFieldPropertiesRequest::builder()
    .collection_name("books")
    .field_name("vector")
    .property_key("mmap.enabled")
    .build()?;
client.drop_collection_field_properties(request).await?;
```
