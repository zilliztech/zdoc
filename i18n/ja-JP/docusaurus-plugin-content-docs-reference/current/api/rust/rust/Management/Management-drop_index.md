---
title: "drop_index() | Rust"
slug: /rust/rust/Management-drop_index
sidebar_label: "drop_index()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションからインデックスを削除します。 | Rust"
type: origin
token: shared-Management-drop_index
displayed_sidebar: rustSidebar

---

# drop_index()

コレクションからインデックスを削除します。

```rust
pub async fn drop_index(&self, request: DropIndexRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = DropIndexRequest::builder()
    .collection_name("books")
    .field_name("embedding")
    .index_name("embedding_idx")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトデータベースを使用します。

- `collection_name: String`

    インデックスを削除するコレクションの名前です。必須です。

- `field_name: String`

    インデックスが作成されているフィールドの名前です。

- `index_name: String`

    削除するインデックスの名前です。空の場合、`field_name` のインデックスが削除されます。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功した場合は `Ok(())` を、失敗した場合は `Error` を返します。

## 例\{#example}

```rust
let request = DropIndexRequest::builder()
    .collection_name("books")
    .index_name("embedding_idx")
    .build()?;
client.drop_index(request).await?;
```
