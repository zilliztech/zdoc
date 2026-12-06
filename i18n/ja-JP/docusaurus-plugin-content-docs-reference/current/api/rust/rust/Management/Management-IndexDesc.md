---
title: "IndexDesc | Rust"
slug: /rust/rust/Management-IndexDesc
sidebar_label: "IndexDesc"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この構造体は、describe または list index 操作で返される、既存のインデックスの構成と状態を表します。 | Rust"
type: origin
token: shared-Management-IndexDesc
displayed_sidebar: rustSidebar

---

# IndexDesc

この構造体は、describe または list index 操作で返される、既存のインデックスの構成と状態を表します。

```rust
pub struct IndexDesc
```

**パラメーター：**

- `index_name: String`

    インデックスの名前です。

- `index_id: i64`

    インデックスの ID です。

- `field_name: String`

    インデックス作成対象フィールドの名前です。

- `index_type: IndexType`

    使用するインデックスの実装です。デフォルトは `IndexType::Invalid` です。詳細は、[IndexType](./Management-IndexType) を参照してください。

- `metric_type: MetricType`

    使用する距離または類似度メトリックです。デフォルトは `MetricType::Default` です。詳細は、[MetricType](./Management-MetricType) を参照してください。

- `extra_params: HashMap<String, String>`

    インデックスの追加パラメーターです。

- `indexed_rows: i64`

    インデックス作成済みの行数です。

- `total_rows: i64`

    インデックス作成対象の総行数です。

- `pending_rows: i64`

    インデックス作成待ちの行数です。

- `state: IndexStateCode`

    インデックスのビルド状態です。デフォルトは `IndexStateCode::None` です。

    この列挙型は、各 [IndexDesc](./Management-IndexDesc) で返されるインデックスのビルド状態を表します。

    ```rust
    pub enum IndexStateCode {
        None,
        Unissued,
        InProgress,
        Finished,
        Failed,
        Retry,
    }
    ```

    **定数：**

    - **None**

        フィールドにインデックスは作成されていません。これがデフォルトです。

    - **Unissued**

        インデックスのビルドタスクは作成されていますが、実行はまだ開始されていません。

    - **InProgress**

        インデックスのビルドは現在進行中です。

    - **Finished**

        インデックスのビルドが正常に完了しました。

    - **Failed**

        インデックスのビルドに失敗しました。

    - **Retry**

        インデックスのビルドに失敗しましたが、再試行されます。

- `failure_reason: String`

    インデックスのビルドに失敗した場合の失敗理由です。

- `min_version: i32`

    インデックスと互換性のある最小の Milvus バージョンです。

- `max_version: i32`

    インデックスと互換性のある最大の Milvus バージョンです。

**メソッド：**

<NextChannel action="exclude">

- `new()` - SDK のデフォルト値で初期化された値を作成します。
- `index_name(value)` / `set_index_name(value)` / `get_index_name()` - インデックス名を設定または取得します。
- `index_id(value)` / `set_index_id(value)` / `get_index_id()` - インデックス ID を設定または取得します。
- `field_name(value)` / `set_field_name(value)` / `get_field_name()` - フィールド名を設定または取得します。
- `index_type(value)` / `set_index_type(value)` / `get_index_type()` - インデックスタイプを設定または取得します。
- `metric_type(value)` / `set_metric_type(value)` / `get_metric_type()` - メトリックタイプを設定または取得します。
- `extra_params(value)` / `set_extra_params(value)` / `get_extra_params()` - 追加パラメーターを設定または取得します。
- `indexed_rows(value)` / `set_indexed_rows(value)` / `get_indexed_rows()` - インデックス作成済みの行数を設定または取得します。
- `total_rows(value)` / `set_total_rows(value)` / `get_total_rows()` - 総行数を設定または取得します。
- `pending_rows(value)` / `set_pending_rows(value)` / `get_pending_rows()` - インデックス作成待ちの行数を設定または取得します。
- `state(value)` / `set_state(value)` / `get_state()` - ビルド状態を設定または取得します。
- `failure_reason(value)` / `set_failure_reason(value)` / `get_failure_reason()` - 失敗理由を設定または取得します。
- `min_version(value)` / `set_min_version(value)` / `get_min_version()` - 最小バージョンを設定または取得します。
- `max_version(value)` / `set_max_version(value)` / `get_max_version()` - 最大バージョンを設定または取得します。

</NextChannel>

<NextChannel action="include">

- `new()`

    SDK のデフォルト値で初期化された値を作成します。

- `index_name(value)` / `set_index_name(value)` / `get_index_name()`

    インデックス名を設定または取得します。

- `index_id(value)` / `set_index_id(value)` / `get_index_id()`

    インデックス ID を設定または取得します。

- `field_name(value)` / `set_field_name(value)` / `get_field_name()`

    フィールド名を設定または取得します。

- `index_type(value)` / `set_index_type(value)` / `get_index_type()`

    インデックスタイプを設定または取得します。

- `metric_type(value)` / `set_metric_type(value)` / `get_metric_type()`

    メトリックタイプを設定または取得します。

- `extra_params(value)` / `set_extra_params(value)` / `get_extra_params()`

    追加パラメーターを設定または取得します。

- `indexed_rows(value)` / `set_indexed_rows(value)` / `get_indexed_rows()`

    インデックス作成済みの行数を設定または取得します。

- `total_rows(value)` / `set_total_rows(value)` / `get_total_rows()`

    総行数を設定または取得します。

- `pending_rows(value)` / `set_pending_rows(value)` / `get_pending_rows()`

    インデックス作成待ちの行数を設定または取得します。

- `state(value)` / `set_state(value)` / `get_state()`

    ビルド状態を設定または取得します。

- `failure_reason(value)` / `set_failure_reason(value)` / `get_failure_reason()`

    失敗理由を設定または取得します。

- `min_version(value)` / `set_min_version(value)` / `get_min_version()`

    最小バージョンを設定または取得します。

- `max_version(value)` / `set_max_version(value)` / `get_max_version()`

    最大バージョンを設定または取得します。

</NextChannel>

## 例\{#example}

```rust
let request = DescribeIndexRequest::builder()
    .collection_name("books")
    .index_name("embedding_idx")
    .build()?;
let resp = client.describe_index(request).await?;
for desc in resp.indexes() {
    println!("state: {:?}", desc.get_state());
}
```
