---
title: "drop_index_properties() | Rust"
slug: /rust/rust/Management-drop_index_properties
sidebar_label: "drop_index_properties()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "既存のインデックスからプロパティを削除します。 | Rust"
type: origin
token: shared-Management-drop_index_properties
displayed_sidebar: rustSidebar

---

# drop_index_properties()

既存のインデックスからプロパティを削除します。

```rust
pub async fn drop_index_properties(&self, request: DropIndexPropertiesRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = DropIndexPropertiesRequest::builder()
    .collection_name("books")
    .index_name("embedding_idx")
    .property_keys(HashSet::from(["mmap.enabled".to_string()]))
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトデータベースを使用します。

- `collection_name: String`

    インデックスを所有するコレクションの名前です。必須です。

- `index_name: String`

    プロパティを削除するインデックスの名前です。必須です。

- `property_keys: HashSet<String>`

    インデックスから削除するプロパティのキーです。追加するには `property_key()` を使用します。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功時は `Ok(())` を返し、失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = DropIndexPropertiesRequest::builder()
    .collection_name("books")
    .index_name("embedding_idx")
    .property_keys(HashSet::from(["mmap.enabled".to_string()]))
    .build()?;
client.drop_index_properties(request).await?;
```
