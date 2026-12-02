---
title: "alter_collection_function() | Rust"
slug: /rust/rust/Collections-alter_collection_function
sidebar_label: "alter_collection_function()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションスキーマにアタッチされている関数を変更します。 | Rust"
type: origin
token: shared-Collections-alter_collection_function
displayed_sidebar: rustSidebar

---

# alter_collection_function()

コレクションスキーマにアタッチされている関数を変更します。

```rust
pub async fn alter_collection_function(&self, request: AlterCollectionFunctionRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = AlterCollectionFunctionRequest::builder()
    .collection_name("books")
    .function(
        Function::new()
            .name("bm25_title")
            .function_type(FunctionType::Bm25)
            .add_output_field("title_vector"),
    )
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトのデータベースを使用します。

- `collection_name: String`

    関数を所有するコレクションの名前です。必須です。

- `function: Option<Function>`

    更新後の関数定義です。必須です。詳細は [Function](./Function-Function) を参照してください。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功を示す空の結果を返します。失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = AlterCollectionFunctionRequest::builder()
    .collection_name("books")
    .function(
        Function::new()
            .name("bm25_title")
            .function_type(FunctionType::Bm25)
            .add_output_field("title_vector"),
    )
    .build()?;
client.alter_collection_function(request).await?;
```
