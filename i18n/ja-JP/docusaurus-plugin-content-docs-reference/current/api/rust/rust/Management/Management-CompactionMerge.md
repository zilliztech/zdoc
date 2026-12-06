---
title: "CompactionMerge | Rust"
slug: /rust/rust/Management-CompactionMerge
sidebar_label: "CompactionMerge"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "GetCompactionPlans および ListCompactionTasks によって返される、1つの Compaction タスクまたはマージプランに関する情報です。 | Rust"
type: origin
token: shared-Management-CompactionMerge
displayed_sidebar: rustSidebar

---

# CompactionMerge

[GetCompactionPlans](./Management-get_compaction_plans) および ListCompactionTasks によって返される、1つの Compaction タスクまたはマージプランに関する情報です。

```rust
pub struct CompactionMerge
```

**メソッド：**

<NextChannel action="exclude">

- `get_source_segment_ids()` (*&[i64]*) -

    マージされるソースセグメントの ID です。

- `get_target_segment_id()` (*i64*) -

    レガシーの単一ターゲットセグメント ID です。サーバーが複数のターゲットを報告する場合は `0` です。

- `get_plan_id()` (*i64*) -

    Compaction プラン ID です。

- `get_trigger_id()` (*i64*) -

    タスクを生成したトリガー ID です。

- `get_collection_id()` (*i64*) -

    タスクを含むコレクションの ID です。

- `get_partition_id()` (*i64*) -

    タスクを含むパーティションの ID です。

- `get_channel()` (*&str*) -

    タスクによって処理されるチャネルです。

- `get_compaction_type()` (*CompactionType*) -

    Compaction のタイプです。

    この列挙型は、Compaction タスクのタイプを表します。

    ```rust
    pub enum CompactionType {
        Undefined,
        Merge,
        Mix,
        Single,
        Minor,
        Major,
        Level0Delete,
        Clustering,
        Sort,
        PartitionKeySort,
        ClusteringPartitionKeySort,
        BumpSchemaVersion,
    }
    ```

    **定数：**

    - **Undefined**

        未指定または認識されない Compaction タイプです。これがデフォルトです。

    - **Merge**

        シール済みセグメントを対象とするマージ Compaction です。

    - **Mix**

        混合 Compaction です。

    - **Single**

        単一セグメント Compaction です。

    - **Minor**

        マイナー Compaction です。

    - **Major**

        メジャー Compaction です。

    - **Level0Delete**

        レベル 0 の削除 Compaction です。

    - **Clustering**

        クラスタリング Compaction です。

    - **Sort**

        ソート Compaction です。

    - **PartitionKeySort**

        パーティションキーによるソート Compaction です。

    - **ClusteringPartitionKeySort**

        クラスタリングとパーティションキーによるソートを組み合わせた Compaction です。

    - **BumpSchemaVersion**

        スキーマバージョンを引き上げる Compaction です。

- `get_state()` (*CompactionTaskState*) -

    タスクのライフサイクル状態です。

    この列挙型は、1つの Compaction タスクのライフサイクル状態を表します。

    ```rust
    pub enum CompactionTaskState {
        Unknown,
        Executing,
        Pipelining,
        Completed,
        Failed,
        Timeout,
        Analyzing,
        Indexing,
        Cleaned,
        MetaSaved,
        Statistic,
    }
    ```

    **定数：**

    - **Unknown**

        タスクの状態は不明です。これがデフォルトです。

    - **Executing**

        タスクは実行中です。

    - **Pipelining**

        タスクはパイプラインで待機しています。

    - **Completed**

        タスクは完了しました。

    - **Failed**

        タスクは失敗しました。

    - **Timeout**

        タスクはタイムアウトしました。

    - **Analyzing**

        タスクはセグメントを分析しています。

    - **Indexing**

        タスクはインデックスを構築しています。

    - **Cleaned**

        タスクはクリーンアップされました。

    - **MetaSaved**

        タスクのメタデータが保存されました。

    - **Statistic**

        タスクは統計を収集しています。

- `get_failure_reason()` (*&str*) -

    失敗理由です。タスクが失敗していない場合は空の文字列です。

- `get_target_segment_ids()` (*&[i64]*) -

    タスクによって生成されたターゲットセグメントの ID です。

</NextChannel>

<NextChannel action="include">

- `get_source_segment_ids()` (*&[i64]*)

    マージされるソースセグメントの ID です。

- `get_target_segment_id()` (*i64*)

    レガシーの単一ターゲットセグメント ID です。サーバーが複数のターゲットを報告する場合は `0` です。

- `get_plan_id()` (*i64*)

    Compaction プラン ID です。

- `get_trigger_id()` (*i64*)

    タスクを生成したトリガー ID です。

- `get_collection_id()` (*i64*)

    タスクを含むコレクションの ID です。

- `get_partition_id()` (*i64*)

    タスクを含むパーティションの ID です。

- `get_channel()` (*&str*)

    タスクによって処理されるチャネルです。

- `get_compaction_type()` (*CompactionType*)

    Compaction のタイプです。

    この列挙型は、Compaction タスクのタイプを表します。

    ```rust
    pub enum CompactionType {
        Undefined,
        Merge,
        Mix,
        Single,
        Minor,
        Major,
        Level0Delete,
        Clustering,
        Sort,
        PartitionKeySort,
        ClusteringPartitionKeySort,
        BumpSchemaVersion,
    }
    ```

    **定数：**

    - **Undefined**

        未指定または認識されない Compaction タイプです。これがデフォルトです。

    - **Merge**

        シール済みセグメントを対象とするマージ Compaction です。

    - **Mix**

        混合 Compaction です。

    - **Single**

        単一セグメント Compaction です。

    - **Minor**

        マイナー Compaction です。

    - **Major**

        メジャー Compaction です。

    - **Level0Delete**

        レベル 0 の削除 Compaction です。

    - **Clustering**

        クラスタリング Compaction です。

    - **Sort**

        ソート Compaction です。

    - **PartitionKeySort**

        パーティションキーによるソート Compaction です。

    - **ClusteringPartitionKeySort**

        クラスタリングとパーティションキーによるソートを組み合わせた Compaction です。

    - **BumpSchemaVersion**

        スキーマバージョンを引き上げる Compaction です。

- `get_state()` (*CompactionTaskState*)

    タスクのライフサイクル状態です。

    この列挙型は、1つの Compaction タスクのライフサイクル状態を表します。

    ```rust
    pub enum CompactionTaskState {
        Unknown,
        Executing,
        Pipelining,
        Completed,
        Failed,
        Timeout,
        Analyzing,
        Indexing,
        Cleaned,
        MetaSaved,
        Statistic,
    }
    ```

    **定数：**

    - **Unknown**

        タスクの状態は不明です。これがデフォルトです。

    - **Executing**

        タスクは実行中です。

    - **Pipelining**

        タスクはパイプラインで待機しています。

    - **Completed**

        タスクは完了しました。

    - **Failed**

        タスクは失敗しました。

    - **Timeout**

        タスクはタイムアウトしました。

    - **Analyzing**

        タスクはセグメントを分析しています。

    - **Indexing**

        タスクはインデックスを構築しています。

    - **Cleaned**

        タスクはクリーンアップされました。

    - **MetaSaved**

        タスクのメタデータが保存されました。

    - **Statistic**

        タスクは統計を収集しています。

- `get_failure_reason()` (*&str*)

    失敗理由です。タスクが失敗していない場合は空の文字列です。

- `get_target_segment_ids()` (*&[i64]*)

    タスクによって生成されたターゲットセグメントの ID です。

</NextChannel>

## 例\{#example}

```rust
for task in resp.merges() {
    println!("{}: {:?}", task.get_plan_id(), task.get_state());
}
```
