---
title: "get_refresh_external_collection_progress() | Rust"
slug: /rust/rust/Management-get_refresh_external_collection_progress
sidebar_label: "get_refresh_external_collection_progress()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "外部コレクションのリフレッシュジョブの状態と進捗を取得します。 | Rust"
type: origin
token: shared-Management-get_refresh_external_collection_progress
displayed_sidebar: rustSidebar

---

# get_refresh_external_collection_progress()

外部コレクションのリフレッシュジョブの状態と進捗を取得します。

```rust
pub async fn get_refresh_external_collection_progress(&self, request: GetRefreshExternalCollectionProgressRequest) -> Result<GetRefreshExternalCollectionProgressResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = GetRefreshExternalCollectionProgressRequest::builder()
    .job_id(job_id)
    .build()?;
```

**リクエストフィールド：**

- `job_id: i64`

    リフレッシュジョブの識別子です。[RefreshExternalCollection](./Management-refresh_external_collection) から返されます。0 より大きい値である必要があります。

**戻り値の型：**

*Result\<GetRefreshExternalCollectionProgressResponse\>*

**戻り値：**

リフレッシュジョブ情報を含む **GetRefreshExternalCollectionProgressResponse** です。操作に失敗した場合は、`Error` を返します。

```rust
GetRefreshExternalCollectionProgressResponse
    job_info() // -> &RefreshExternalCollectionJobInfo
```

**メソッド：**

<NextChannel action="exclude">

- `job_info()` (*&RefreshExternalCollectionJobInfo*) -

    リフレッシュジョブ情報です。詳細は、[RefreshExternalCollectionJobInfo](./Management-RefreshExternalCollectionJobInfo) を参照してください。

</NextChannel>

<NextChannel action="include">

- `job_info()` (*&RefreshExternalCollectionJobInfo*)

    リフレッシュジョブ情報です。詳細は、[RefreshExternalCollectionJobInfo](./Management-RefreshExternalCollectionJobInfo) を参照してください。

</NextChannel>

## 例\{#example}

```rust
let request = GetRefreshExternalCollectionProgressRequest::builder()
    .job_id(job_id)
    .build()?;
let resp = client.get_refresh_external_collection_progress(request).await?;
println!("state: {:?}", resp.job_info().get_state());
```
