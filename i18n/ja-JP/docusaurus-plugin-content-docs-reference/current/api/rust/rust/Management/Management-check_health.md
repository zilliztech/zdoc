---
title: "check_health() | Rust"
slug: /rust/rust/Management-check_health
sidebar_label: "check_health()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "接続先の Milvus サーバーが正常かどうかを確認します。 | Rust"
type: origin
token: shared-Management-check_health
displayed_sidebar: rustSidebar

---

# check_health()

接続先の Milvus サーバーが正常かどうかを確認します。

```rust
pub async fn check_health(&self, request: CheckHealthRequest) -> Result<CheckHealthResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = CheckHealthRequest::builder()
    .build()?;
```

**リクエストフィールド：**

このリクエストにはフィールドがありません。

**戻り値の型：**

*Result\<CheckHealthResponse\>*

**戻り値：**

サーバーのヘルス状態とクォータ状態を含む **CheckHealthResponse** です。操作に失敗した場合は `Error` を返します。

```rust
CheckHealthResponse
    is_healthy() // -> bool
    reasons() // -> &[String]
    quota_states() // -> &[String]
```

**メソッド：**

<NextChannel action="exclude">

- `is_healthy()`（*bool*） -

    サーバーが正常かどうかを示します。

- `reasons()`（*&[String]*） -

    失敗がある場合も含めたヘルスチェックの理由です。

- `quota_states()`（*&[String]*） -

    サーバーによって報告される現在のクォータ状態です。

</NextChannel>

<NextChannel action="include">

- `is_healthy()` (*bool*)

    サーバーが正常かどうかを示します。

- `reasons()` (*&[String]*)

    失敗がある場合も含めたヘルスチェックの理由です。

- `quota_states()` (*&[String]*)

    サーバーによって報告される現在のクォータ状態です。

</NextChannel>

## 例\{#example}

```rust
let request = CheckHealthRequest::builder().build()?;
let resp = client.check_health(request).await?;
assert!(resp.is_healthy());
```
