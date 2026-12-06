---
title: "run_analyzer() | Rust"
slug: /rust/rust/Vector-run_analyzer
sidebar_label: "run_analyzer()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "指定されたテキストに対してアナライザーを実行し、結果のトークンを返します。 | Rust"
type: origin
token: shared-Vector-run_analyzer
displayed_sidebar: rustSidebar

---

# run_analyzer()

指定されたテキストに対してアナライザーを実行し、結果のトークンを返します。

```rust
pub async fn run_analyzer(&self, request: RunAnalyzerRequest) -> Result<RunAnalyzerResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = RunAnalyzerRequest::builder()
    .collection_name("books")
    .field_name("title")
    .texts(["The quick brown fox"])
    .with_detail(true)
    .build()?;
```

**リクエストフィールド：**

- `analyzer_params: Option<serde_json::Value>`

    JSON オブジェクトとしてのインラインアナライザー構成です。指定した場合、`collection_name` と `field_name` は不要です。指定しない場合は、コレクションのフィールドアナライザーが使用されます。

- `texts: Vec<String>`

    分析するテキストです。少なくとも1つのテキストが必要です。

- `with_detail: bool`

    レスポンスにオフセットや位置などのトークン詳細を含めるかどうかを指定します。

- `with_hash: bool`

    レスポンスにトークンハッシュを含めるかどうかを指定します。

- `database_name: Option<String>`

    対象データベースの名前です。空の場合は、デフォルトのデータベースが使用されます。

- `collection_name: String`

    フィールドアナライザーを所有するコレクションの名前です。`analyzer_params` が指定されていない場合に必要です。

- `field_name: String`

    アナライザーが使用されるフィールドの名前です。`analyzer_params` が指定されていない場合に必要です。

- `analyzer_names: Vec<String>`

    実行するアナライザーの名前です。

**戻り値の型：**

*Result\<RunAnalyzerResponse\>*

**戻り値：**

分析された各テキストに対して生成されたトークンを含む **RunAnalyzerResponse** です。操作が失敗した場合は、`Error` を返します。

```rust
RunAnalyzerResponse
    results() // -> &[AnalyzerResult]
```

**メソッド：**

<NextChannel action="exclude">

- `results()` (*&[AnalyzerResult]*) -

    アナライザーの結果です。入力テキストごとに1つずつ返されます。

    - `get_tokens()` (*&[AnalyzerToken]*) -

        アナライザーによって生成されたトークンです。

        - `get_text()` (*&str*) -

            トークンのテキストです。

        - `get_start_offset()` (*i64*) -

            入力テキスト内のトークンの開始オフセットです。

        - `get_end_offset()` (*i64*) -

            入力テキスト内のトークンの終了オフセットです。

        - `get_position()` (*i64*) -

            トークンの位置です。

        - `get_position_length()` (*i64*) -

            トークンがまたがる位置の数です。

        - `get_hash()` (*u32*) -

            トークンのハッシュです。

</NextChannel>

<NextChannel action="include">

- `results()` (*&[AnalyzerResult]*)

    アナライザーの結果です。入力テキストごとに1つずつ返されます。

    - `get_tokens()` (*&[AnalyzerToken]*)

        アナライザーによって生成されたトークンです。

        - `get_text()` (*&str*)

            トークンのテキストです。

        - `get_start_offset()` (*i64*)

            入力テキスト内のトークンの開始オフセットです。

        - `get_end_offset()` (*i64*)

            入力テキスト内のトークンの終了オフセットです。

        - `get_position()` (*i64*)

            トークンの位置です。

        - `get_position_length()` (*i64*)

            トークンがまたがる位置の数です。

        - `get_hash()` (*u32*)

            トークンのハッシュです。

</NextChannel>

## 例\{#example}

```rust
let request = RunAnalyzerRequest::builder()
    .collection_name("books")
    .field_name("title")
    .texts(["The quick brown fox"])
    .with_detail(true)
    .build()?;
let resp = client.run_analyzer(request).await?;
```
