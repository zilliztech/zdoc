---
title: "server_version() | Rust"
slug: /rust/rust/Management-server_version
sidebar_label: "server_version()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "接続先の Milvus サーバーのバージョンと、オプションのビルド詳細を返します。 | Rust"
type: origin
token: shared-Management-server_version
displayed_sidebar: rustSidebar

---

# server_version()

接続先の Milvus サーバーのバージョンと、オプションのビルド詳細を返します。

```rust
pub async fn server_version(&self, request: GetServerVersionRequest) -> Result<GetServerVersionResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = GetServerVersionRequest::builder()
    .build()?;
```

**リクエストフィールド：**

- `detail: bool`

    レスポンスに git コミット、Go バージョン、デプロイモードなどのビルド詳細を含めるかどうかを指定します。`false` の場合は、バージョン文字列のみが返されます。

**戻り値の型：**

*Result\<GetServerVersionResponse\>*

**戻り値：**

サーバーのバージョンとオプションのビルド詳細を含む **GetServerVersionResponse** です。操作が失敗した場合は、`Error` を返します。

```rust
GetServerVersionResponse
    version() // -> &str
    build_time() // -> Option<&str>
    git_commit() // -> Option<&str>
    go_version() // -> Option<&str>
    deploy_mode() // -> Option<&str>
```

**メソッド：**

<NextChannel action="exclude">

- `version()` (*&str*) -

    サーバーのバージョン文字列です。

- `build_time()` (*Option&lt;&str&gt;*) -

    報告される場合のサーバーのビルド時刻です。

- `git_commit()` (*Option&lt;&str&gt;*) -

    報告される場合のサーバービルドの git コミットです。

- `go_version()` (*Option&lt;&str&gt;*) -

    報告される場合の、サーバーのビルドに使用された Go バージョンです。

- `deploy_mode()` (*Option&lt;&str&gt;*) -

    報告される場合のサーバーのデプロイモードです。

</NextChannel>

<NextChannel action="include">

- `version()` (*&str*)

    サーバーのバージョン文字列です。

- `build_time()` (*Option&lt;&str&gt;*)

    報告される場合のサーバーのビルド時刻です。

- `git_commit()` (*Option&lt;&str&gt;*)

    報告される場合のサーバービルドの git コミットです。

- `go_version()` (*Option&lt;&str&gt;*)

    報告される場合の、サーバーのビルドに使用された Go バージョンです。

- `deploy_mode()` (*Option&lt;&str&gt;*)

    報告される場合のサーバーのデプロイモードです。

</NextChannel>

## 例\{#example}

```rust
let request = GetServerVersionRequest::builder()
    .detail(true)
    .build()?;
let resp = client.server_version(request).await?;
println!("server: {}", resp.version());
```
