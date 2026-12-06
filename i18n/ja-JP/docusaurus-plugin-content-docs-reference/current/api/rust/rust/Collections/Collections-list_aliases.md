---
title: "list_aliases() | Rust"
slug: /rust/rust/Collections-list_aliases
sidebar_label: "list_aliases()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "選択したデータベース内のコレクションに関連付けられているエイリアスを一覧表示します。 | Rust"
type: origin
token: shared-Collections-list_aliases
displayed_sidebar: rustSidebar

---

# list_aliases()

選択したデータベース内のコレクションに関連付けられているエイリアスを一覧表示します。

```rust
pub async fn list_aliases(&self, request: ListAliasesRequest) -> Result<ListAliasesResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = ListAliasesRequest::builder()
    .collection_name("books")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトのデータベースを使用します。

- `collection_name: String`

    エイリアスを一覧表示するコレクションの名前です。

**戻り値の型：**

*Result\<ListAliasesResponse\>*

**戻り値：**

コレクションのエイリアスを含む **ListAliasesResponse** です。操作に失敗した場合は `Error` を返します。

```rust
ListAliasesResponse
    database_name() // -> &str
    collection_name() // -> &str
    aliases() // -> &[String]
```

**メソッド：**

<NextChannel action="exclude">

- `database_name()` (*&str*) -

    エイリアスが設定されたコレクションを格納するデータベースです。

- `collection_name()` (*&str*) -

    エイリアスが参照するコレクションです。

- `aliases()` (*&[String]*) -

    コレクションのエイリアスです。

</NextChannel>

<NextChannel action="include">

- `database_name()` (*&str*)

    エイリアスが設定されたコレクションを格納するデータベースです。

- `collection_name()` (*&str*)

    エイリアスが参照するコレクションです。

- `aliases()` (*&[String]*)

    コレクションのエイリアスです。

</NextChannel>

## 例\{#example}

```rust
let request = ListAliasesRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.list_aliases(request).await?;
for alias in resp.aliases() {
    println!("alias: {alias}");
}
```
