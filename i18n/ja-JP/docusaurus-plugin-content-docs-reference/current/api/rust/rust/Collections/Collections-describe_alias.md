---
title: "describe_alias() | Rust"
slug: /rust/rust/Collections-describe_alias
sidebar_label: "describe_alias()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "エイリアスを、そのデータベースと正規のコレクション名に解決します。 | Rust"
type: origin
token: shared-Collections-describe_alias
displayed_sidebar: rustSidebar

---

# describe_alias()

エイリアスを、そのデータベースと正規のコレクション名に解決します。

```rust
pub async fn describe_alias(&self, request: DescribeAliasRequest) -> Result<DescribeAliasResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = DescribeAliasRequest::builder()
    .alias("featured")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトのデータベースが使用されます。

- `alias: String`

    解決するエイリアスです。必須です。

**戻り値の型：**

*Result\<DescribeAliasResponse\>*

**戻り値：**

エイリアスの参照先のコレクションを含む **DescribeAliasResponse** です。操作が失敗した場合は、`Error` を返します。

```rust
DescribeAliasResponse
    database_name() // -> &str
    alias() // -> &str
    collection_name() // -> &str
```

**メソッド：**

<NextChannel action="exclude">

- `database_name()` (*&str*) -

    エイリアスを保持するデータベースです。

- `alias()` (*&str*) -

    エイリアス名です。

- `collection_name()` (*&str*) -

    エイリアスが参照するコレクションです。

</NextChannel>

<NextChannel action="include">

- `database_name()` (*&str*)

    エイリアスを保持するデータベースです。

- `alias()` (*&str*)

    エイリアス名です。

- `collection_name()` (*&str*)

    エイリアスが参照するコレクションです。

</NextChannel>

## 例\{#example}

```rust
let request = DescribeAliasRequest::builder()
    .alias("featured")
    .build()?;
let resp = client.describe_alias(request).await?;
println!("alias {} -> {}", resp.alias(), resp.collection_name());
```
