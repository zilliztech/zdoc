---
title: "drop_function_field() | Rust"
slug: /rust/rust/Collections-drop_function_field
sidebar_label: "drop_function_field()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションから関数とその出力フィールドを削除します。 | Rust"
type: origin
token: shared-Collections-drop_function_field
displayed_sidebar: rustSidebar

---

# drop_function_field()

コレクションから関数とその出力フィールドを削除します。

```rust
pub async fn drop_function_field(&self, request: DropFunctionFieldRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = DropFunctionFieldRequest::builder()
    .collection_name("books")
    .function_name("bm25_title")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合は、デフォルトのデータベースを使用します。

- `collection_name: String`

    関数が属するコレクションの名前です。必須です。

- `function_name: String`

    削除する関数の名前です。その出力フィールドも関数とともに削除されます。必須です。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功を示す空の結果を返します。失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = DropFunctionFieldRequest::builder()
    .collection_name("books")
    .function_name("bm25_title")
    .build()?;
client.drop_function_field(request).await?;
```
