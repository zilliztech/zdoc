---
title: "drop_collection_field() | Rust"
slug: /rust/rust/Collections-drop_collection_field
sidebar_label: "drop_collection_field()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションからフィールドを削除します。 | Rust"
type: origin
token: shared-Collections-drop_collection_field
displayed_sidebar: rustSidebar

---

# drop_collection_field()

コレクションからフィールドを削除します。

```rust
pub async fn drop_collection_field(&self, request: DropCollectionFieldRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = DropCollectionFieldRequest::builder()
    .collection_name("books")
    .field_name("vector")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトのデータベースを使用します。

- `collection_name: String`

    変更するコレクションの名前です。必須です。

- `field_name: Option<String>`

    削除するフィールドの名前です。`field_name` または `field_id` のいずれか一方を指定する必要があります。構造体のサブフィールドは、角括弧で囲まれた `struct[sub]` パス（たとえば、`clips[note]`）を使用して削除します。親構造体と子は C 形式の識別子である必要があります。

- `field_id: Option<i64>`

    削除するフィールドの ID です。`field_name` または `field_id` のいずれか一方を指定する必要があります。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功を示す空の結果を返します。失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = DropCollectionFieldRequest::builder()
    .collection_name("books")
    .field_name("vector")
    .build()?;
client.drop_collection_field(request).await?;
```
