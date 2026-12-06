---
title: "describe_database() | Rust"
slug: /rust/rust/Database-describe_database
sidebar_label: "describe_database()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "データベースのメタデータとプロパティを取得します。 | Rust"
type: origin
token: shared-Database-describe_database
displayed_sidebar: rustSidebar

---

# describe_database()

データベースのメタデータとプロパティを取得します。

```rust
pub async fn describe_database(&self, request: DescribeDatabaseRequest) -> Result<DescribeDatabaseResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = DescribeDatabaseRequest::builder()
    .database_name("my_database")
    .build()?;
```

**リクエストフィールド：**

- `database_name: String`

    詳細を取得するデータベースの名前です。必須です。

**戻り値の型：**

*Result\<DescribeDatabaseResponse\>*

**戻り値：**

データベースの詳細を含む **DescribeDatabaseResponse** を返します。操作が失敗した場合、`Error` を返します。

```rust
DescribeDatabaseResponse
    database_name() // -> &str
    database_id() // -> i64
    created_timestamp() // -> u64
    properties() // -> &HashMap<String, String>
```

**メソッド：**

<NextChannel action="exclude">

- `database_name()` (*&str*) -

    データベースの名前です。

- `database_id()` (*i64*) -

    データベースの ID です。

- `created_timestamp()` (*u64*) -

    データベースが作成されたときのタイムスタンプです。

- `properties()` (*&HashMap&lt;String, String&gt;*) -

    データベースのプロパティです。

</NextChannel>

<NextChannel action="include">

- `database_name()` (*&str*)

    データベースの名前です。

- `database_id()` (*i64*)

    データベースの ID です。

- `created_timestamp()` (*u64*)

    データベースが作成されたときのタイムスタンプです。

- `properties()` (*&HashMap&lt;String, String&gt;*)

    データベースのプロパティです。

</NextChannel>

## 例\{#example}

```rust
let request = DescribeDatabaseRequest::builder()
    .database_name("my_database")
    .build()?;
let resp = client.describe_database(request).await?;
println!("properties: {:?}", resp.properties());
```
