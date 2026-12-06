---
title: "get_compaction_state() | Rust"
slug: /rust/rust/Management-get_compaction_state
sidebar_label: "get_compaction_state()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Compaction アクションの状態を取得します。 | Rust"
type: origin
token: shared-Management-get_compaction_state
displayed_sidebar: rustSidebar

---

# get_compaction_state()

Compaction アクションの状態を取得します。

```rust
pub async fn get_compaction_state(&self, request: GetCompactionStateRequest) -> Result<GetCompactionStateResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = GetCompactionStateRequest::builder()
    .compaction_id(compaction_id)
    .build()?;
```

**リクエストフィールド：**

- `compaction_id: i64`

    Compaction アクションの識別子です。[Compact](./Management-compact) によって返されます。0 より大きい必要があります。

**戻り値の型：**

*Result\<GetCompactionStateResponse\>*

**戻り値：**

Compaction の状態とプランの件数を含む **GetCompactionStateResponse** を返します。操作が失敗した場合は、`Error` を返します。

```rust
GetCompactionStateResponse
    state() // -> CompactionStateCode
    executing_plans() // -> i64
    timed_out_plans() // -> i64
    completed_plans() // -> i64
    failed_plans() // -> i64
```

**メソッド：**

<NextChannel action="exclude">

- `state()` (*CompactionStateCode*) -

    Compaction アクションの状態です。[CompactionStateCode](./Management-CompactionStateCode) を参照してください。

- `executing_plans()` (*i64*) -

    現在も実行中の Compaction プランの数です。

- `timed_out_plans()` (*i64*) -

    タイムアウトした Compaction プランの数です。

- `completed_plans()` (*i64*) -

    完了した Compaction プランの数です。

- `failed_plans()` (*i64*) -

    失敗した Compaction プランの数です。

</NextChannel>

<NextChannel action="include">

- `state()` (*CompactionStateCode*)

    Compaction アクションの状態です。[CompactionStateCode](./Management-CompactionStateCode) を参照してください。

- `executing_plans()` (*i64*)

    現在も実行中の Compaction プランの数です。

- `timed_out_plans()` (*i64*)

    タイムアウトした Compaction プランの数です。

- `completed_plans()` (*i64*)

    完了した Compaction プランの数です。

- `failed_plans()` (*i64*)

    失敗した Compaction プランの数です。

</NextChannel>

## 例\{#example}

```rust
let request = GetCompactionStateRequest::builder()
    .compaction_id(compaction_id)
    .build()?;
let resp = client.get_compaction_state(request).await?;
println!("state: {:?}, failed: {}", resp.state(), resp.failed_plans());
```
