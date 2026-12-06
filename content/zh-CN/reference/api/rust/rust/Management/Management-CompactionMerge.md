---
title: "CompactionMerge | Rust"
slug: /rust/rust/Management-CompactionMerge
sidebar_label: "CompactionMerge"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "由 GetCompactionPlans 和 ListCompactionTasks 返回的一个 Compaction 任务或合并计划的相关信息。 | Rust"
type: origin
token: shared-Management-CompactionMerge
displayed_sidebar: rustSidebar

---

# CompactionMerge

由 [GetCompactionPlans](./Management-get_compaction_plans) 和 ListCompactionTasks 返回的一个 Compaction 任务或合并计划的相关信息。

```rust
pub struct CompactionMerge
```

**方法：**

<NextChannel action="exclude">

- `get_source_segment_ids()` （*&[i64]*） -

    正在合并的源 Segment 的 ID。

- `get_target_segment_id()` （*i64*） -

    旧版的单目标 Segment ID，当服务器报告多个目标时为 `0`。

- `get_plan_id()` （*i64*） -

    Compaction 计划 ID。

- `get_trigger_id()` （*i64*） -

    生成该任务的触发 ID。

- `get_collection_id()` （*i64*） -

    包含该任务的 Collection 的 ID。

- `get_partition_id()` （*i64*） -

    包含该任务的 Partition 的 ID。

- `get_channel()` （*&str*） -

    该任务处理的通道。

- `get_compaction_type()` （*CompactionType*） -

    Compaction 的类型。

    此枚举表示一个 Compaction 任务的类型。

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

    **常量：**

    - **Undefined**

        未指定或无法识别的 Compaction 类型。这是默认值。

    - **Merge**

        对已封存的 Segment 执行合并 Compaction。

    - **Mix**

        混合 Compaction。

    - **Single**

        单 Segment Compaction。

    - **Minor**

        次要 Compaction。

    - **Major**

        主要 Compaction。

    - **Level0Delete**

        Level-0 删除 Compaction。

    - **Clustering**

        聚类 Compaction。

    - **Sort**

        排序 Compaction。

    - **PartitionKeySort**

        按 Partition key 排序的 Compaction。

    - **ClusteringPartitionKeySort**

        聚类和按 Partition key 排序组合的 Compaction。

    - **BumpSchemaVersion**

        提升 Schema 版本的 Compaction。

- `get_state()` （*CompactionTaskState*） -

    任务的生命周期状态。

    此枚举表示一个 Compaction 任务的生命周期状态。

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

    **常量：**

    - **Unknown**

        任务状态未知。这是默认值。

    - **Executing**

        任务正在运行。

    - **Pipelining**

        任务正在流水线中等待。

    - **Completed**

        任务已完成。

    - **Failed**

        任务已失败。

    - **Timeout**

        任务已超时。

    - **Analyzing**

        任务正在分析 Segment。

    - **Indexing**

        任务正在构建索引。

    - **Cleaned**

        任务已清理。

    - **MetaSaved**

        任务元数据已保存。

    - **Statistic**

        任务正在收集统计信息。

- `get_failure_reason()` （*&str*） -

    失败原因；当任务尚未失败时为空字符串。

- `get_target_segment_ids()` （*&[i64]*） -

    该任务生成的目标 Segment ID。

</NextChannel>

<NextChannel action="include">

- `get_source_segment_ids()` (*&[i64]*)

    正在合并的源 Segment 的 ID。

- `get_target_segment_id()` (*i64*)

    旧版的单目标 Segment ID，当服务器报告多个目标时为 `0`。

- `get_plan_id()` (*i64*)

    Compaction 计划 ID。

- `get_trigger_id()` (*i64*)

    生成该任务的触发 ID。

- `get_collection_id()` (*i64*)

    包含该任务的 Collection 的 ID。

- `get_partition_id()` (*i64*)

    包含该任务的 Partition 的 ID。

- `get_channel()` (*&str*)

    该任务处理的通道。

- `get_compaction_type()` (*CompactionType*)

    Compaction 的类型。

    此枚举表示一个 Compaction 任务的类型。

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

    **常量：**

    - **Undefined**

        未指定或无法识别的 Compaction 类型。这是默认值。

    - **Merge**

        对已封存的 Segment 执行合并 Compaction。

    - **Mix**

        混合 Compaction。

    - **Single**

        单 Segment Compaction。

    - **Minor**

        次要 Compaction。

    - **Major**

        主要 Compaction。

    - **Level0Delete**

        Level-0 删除 Compaction。

    - **Clustering**

        聚类 Compaction。

    - **Sort**

        排序 Compaction。

    - **PartitionKeySort**

        按 Partition key 排序的 Compaction。

    - **ClusteringPartitionKeySort**

        聚类和按 Partition key 排序组合的 Compaction。

    - **BumpSchemaVersion**

        提升 Schema 版本的 Compaction。

- `get_state()` (*CompactionTaskState*)

    任务的生命周期状态。

    此枚举表示一个 Compaction 任务的生命周期状态。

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

    **常量：**

    - **Unknown**

        任务状态未知。这是默认值。

    - **Executing**

        任务正在运行。

    - **Pipelining**

        任务正在流水线中等待。

    - **Completed**

        任务已完成。

    - **Failed**

        任务已失败。

    - **Timeout**

        任务已超时。

    - **Analyzing**

        任务正在分析 Segment。

    - **Indexing**

        任务正在构建索引。

    - **Cleaned**

        任务已清理。

    - **MetaSaved**

        任务元数据已保存。

    - **Statistic**

        任务正在收集统计信息。

- `get_failure_reason()` (*&str*)

    失败原因；当任务尚未失败时为空字符串。

- `get_target_segment_ids()` (*&[i64]*)

    该任务生成的目标 Segment ID。

</NextChannel>

## 示例\{#example}

```rust
for task in resp.merges() {
    println!("{}: {:?}", task.get_plan_id(), task.get_state());
}
```
