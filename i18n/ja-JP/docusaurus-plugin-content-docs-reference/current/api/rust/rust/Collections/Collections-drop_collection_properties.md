---
title: "drop_collection_properties() | Rust"
slug: /rust/rust/Collections-drop_collection_properties
sidebar_label: "drop_collection_properties()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションからプロパティを削除します。 | Rust"
type: origin
token: shared-Collections-drop_collection_properties
displayed_sidebar: rustSidebar

---

# drop_collection_properties()

コレクションからプロパティを削除します。

```rust
pub async fn drop_collection_properties(&self, request: DropCollectionPropertiesRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = DropCollectionPropertiesRequest::builder()
    .collection_name("books")
    .property_key("collection.ttl.seconds")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象のデータベースの名前です。空の場合はデフォルトのデータベースを使用します。

- `collection_name: String`

    変更するコレクションの名前です。必須です。

- `property_keys: HashSet<String>`

    削除するプロパティのキーです。少なくとも 1 つのキーが必要です。キーを追加するには `property_key()` を使用します。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功を示す空の結果を返します。失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = DropCollectionPropertiesRequest::builder()
    .collection_name("books")
    .property_key("collection.ttl.seconds")
    .build()?;
client.drop_collection_properties(request).await?;
```
