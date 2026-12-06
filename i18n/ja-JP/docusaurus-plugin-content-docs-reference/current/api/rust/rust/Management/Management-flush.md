---
title: "flush() | Rust"
slug: /rust/rust/Management-flush
sidebar_label: "flush()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "指定されたコレクションの保留中の挿入データを永続ストレージにフラッシュします。 | Rust"
type: origin
token: shared-Management-flush
displayed_sidebar: rustSidebar

---

# flush()

指定されたコレクションの保留中の挿入データを永続ストレージにフラッシュします。

```rust
pub async fn flush(&self, request: FlushRequest) -> Result<FlushResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = FlushRequest::builder()
    .collection_names(["books"])
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合は、デフォルトのデータベースが使用されます。

- `collection_names: Vec<String>`

    フラッシュするコレクションの名前です。空でない値を1つ以上指定する必要があります。

- `wait_flushed_ms: i64`

    返されたすべてのセグメントがフラッシュされるまでの最大待機時間です。ゼロの場合は無期限に待機し、負の値は無効です。

**戻り値の型：**

*Result\<FlushResponse\>*

**戻り値：**

フラッシュされたセグメント ID とタイムスタンプを含む **FlushResponse** です。操作に失敗した場合は、`Error` を返します。

```rust
FlushResponse
    database_name() // -> &str
    segment_ids() // -> &HashMap<String, Vec<i64>>
    flush_timestamps() // -> &HashMap<String, u64>
```

**メソッド：**

<NextChannel action="exclude">

- `database_name()` (*&str*) -

    フラッシュされたコレクションを保持するデータベースです。

- `segment_ids()` (*&HashMap&lt;String, Vec&lt;i64&gt;&gt;*) -

    フラッシュされた各コレクションで生成されたセグメント ID です。

- `flush_timestamps()` (*&HashMap&lt;String, u64&gt;*) -

    コレクションごとのフラッシュタイムスタンプです。

</NextChannel>

<NextChannel action="include">

- `database_name()` (*&str*)

    フラッシュされたコレクションを保持するデータベースです。

- `segment_ids()` (*&HashMap&lt;String, Vec&lt;i64&gt;&gt;*)

    フラッシュされた各コレクションで生成されたセグメント ID です。

- `flush_timestamps()` (*&HashMap&lt;String, u64&gt;*)

    コレクションごとのフラッシュタイムスタンプです。

</NextChannel>

## 例\{#example}

```rust
let request = FlushRequest::builder()
    .collection_names(["books"])
    .wait_flushed_ms(60_000)
    .build()?;
let resp = client.flush(request).await?;
```
