---
title: "list_databases() | Rust"
slug: /rust/rust/Database-list_databases
sidebar_label: "list_databases()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "認証済みユーザーに表示されるデータベースを一覧表示します。 | Rust"
type: origin
token: shared-Database-list_databases
displayed_sidebar: rustSidebar

---

# list_databases()

認証済みユーザーに表示されるデータベースを一覧表示します。

```rust
pub async fn list_databases(&self, request: ListDatabasesRequest) -> Result<ListDatabasesResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = ListDatabasesRequest::builder()
    .build()?;
```

**リクエストフィールド：**

このリクエストにはフィールドがありません。

**戻り値の型：**

*Result\<ListDatabasesResponse\>*

**戻り値：**

データベースの名前を含む **ListDatabasesResponse** です。操作に失敗した場合は `Error` を返します。

```rust
ListDatabasesResponse
    database_names() // -> &[String]
```

**メソッド：**

<NextChannel action="exclude">

- `database_names()` (*&[String]*) -

    データベースの名前です。

</NextChannel>

<NextChannel action="include">

- `database_names()` (*&[String]*)

    データベースの名前です。

</NextChannel>

## 例\{#example}

```rust
let request = ListDatabasesRequest::builder().build()?;
let resp = client.list_databases(request).await?;
for name in resp.database_names() {
    println!("database: {name}");
}
```
