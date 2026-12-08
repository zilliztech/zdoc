---
title: "CompactionPlan | C++"
slug: /cpp/cpp/Management-CompactionPlan
sidebar_label: "CompactionPlan"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "描述 Compaction 响应中的一个 Compaction 任务。`CompactionPlan` 还包含任务类型枚举和任务状态枚举。 | C++"
type: origin
token: shared-Management-CompactionPlan
displayed_sidebar: cppSidebar

---

# CompactionPlan

描述 Compaction 响应中的一个 Compaction 任务。`CompactionPlan` 还包含任务类型枚举和任务状态枚举。

```cpp
CompactionPlan();
CompactionPlan(const std::vector<int64_t>& segments, int64_t dst_segment);
CompactionPlan(std::vector<int64_t>&& segments, int64_t dst_segment);
```

**方法：**

- `const std::vector<int64_t>& SourceSegments() const`

    返回源 Segment ID。

- `void SetSourceSegments(const std::vector<int64_t>& segments)`

    设置源 Segment ID。

- `void SetSourceSegments(std::vector<int64_t>&& segments)`

    设置源 Segment ID。该向量通过右值引用传递。

- `int64_t DestinySegemnt() const`

    返回旧版 Compaction API 中的单个目标 Segment ID。对于详细任务，优先使用 `Targets()`。

- `void SetDestinySegemnt(int64_t id)`

    设置目标 Segment ID。

- `int64_t PlanId() const`

    返回服务器端的 Compaction 任务标识符。

- `void SetPlanId(int64_t plan_id)`

    设置服务器端的 Compaction 任务标识符。

- `int64_t TriggerId() const`

    返回 Compaction 触发 ID。

- `void SetTriggerId(int64_t trigger_id)`

    设置 Compaction 触发 ID。

- `int64_t CollectionId() const`

    返回 Collection ID。

- `void SetCollectionId(int64_t collection_id)`

    设置 Collection ID。

- `int64_t PartitionId() const`

    返回 Partition ID。

- `void SetPartitionId(int64_t partition_id)`

    设置 Partition ID。

- `const std::string& Channel() const`

    返回此任务处理的通道。

- `void SetChannel(const std::string& channel)`

    设置此任务处理的通道。

- `CompactionType Type() const`

    返回 Compaction 类型。

- `void SetType(CompactionType type)`

    设置 Compaction 类型。

- `CompactionTaskState State() const`

    返回任务状态。

- `void SetState(CompactionTaskState state)`

    设置任务状态。

- `const std::string& FailureReason() const`

    返回失败原因；如果任务尚未失败，则返回空字符串。

- `void SetFailureReason(const std::string& failure_reason)`

    设置失败原因。

- `const std::vector<int64_t>& Targets() const`

    返回完整的输出 Segment 集。

- `void SetTargets(const std::vector<int64_t>& targets)`

    设置输出 Segment 集。

- `void SetTargets(std::vector<int64_t>&& targets)`

    设置输出 Segment 集。该向量通过右值引用传递。

## CompactionType\{#compactiontype}

```cpp
enum class CompactionType {
    UNDEFINED = 0,
    MERGE = 2,
    MIX = 3,
    SINGLE = 4,
    MINOR = 5,
    MAJOR = 6,
    LEVEL0_DELETE = 7,
    CLUSTERING = 8,
    SORT = 9,
    PARTITION_KEY_SORT = 10,
    CLUSTERING_PARTITION_KEY_SORT = 11,
    BUMP_SCHEMA_VERSION = 12,
};
```

**常量：**

- **UNDEFINED** (0)

    服务器未提供类型。

- **MERGE** (2)

    合并 Segment。

- **MIX** (3)

    执行混合 Compaction。

- **SINGLE** (4)

    对一个 Segment 执行 Compaction。

- **MINOR** (5)

    执行 minor Compaction。

- **MAJOR** (6)

    执行 major Compaction。

- **LEVEL0_DELETE** (7)

    应用 Level-0 删除记录。

- **CLUSTERING** (8)

    执行向量聚类 Compaction。

- **SORT** (9)

    执行数据排序 Compaction。

- **PARTITION_KEY_SORT** (10)

    按 Partition key 对数据排序。

- **CLUSTERING_PARTITION_KEY_SORT** (11)

    将聚类与 Partition key 排序相结合。

- **BUMP_SCHEMA_VERSION** (12)

    递增 Schema 版本。

## CompactionTaskState\{#compactiontaskstate}

```cpp
enum class CompactionTaskState {
    UNKNOWN = 0,
    EXECUTING = 1,
    PIPELINING = 2,
    COMPLETED = 3,
    FAILED = 4,
    TIMEOUT = 5,
    ANALYZING = 6,
    INDEXING = 7,
    CLEANED = 8,
    META_SAVED = 9,
    STATISTIC = 10,
};
```

**常量：**

- **UNKNOWN** (0)

    服务器未提供状态。

- **EXECUTING** (1)

    任务正在执行。

- **PIPELINING** (2)

    任务正在以流水线方式处理工作。

- **COMPLETED** (3)

    任务已成功完成。

- **FAILED** (4)

    任务失败。请参见 `FailureReason()`。

- **TIMEOUT** (5)

    任务已超时。

- **ANALYZING** (6)

    任务正在分析输入数据。

- **INDEXING** (7)

    任务正在构建索引。

- **CLEANED** (8)

    临时任务资源已清理。

- **META_SAVED** (9)

    任务元数据已保存。

- **STATISTIC** (10)

    任务正在收集统计信息。

## 示例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
#include <iostream>
using namespace milvus;

// GetCompactionPlans() returns the compaction plans for the collection
auto client = MilvusClientV2::Create();
client->Connect(ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));

GetCompactionPlansResponse response;
auto status = client->GetCompactionPlans(
    GetCompactionPlansRequest().WithCompactionID(compaction_id),
    response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
for (const auto& plan : response.Plans()) {
    std::cout << "plan " << plan.PlanId()
              << " type=" << static_cast<int>(plan.Type())
              << " state=" << static_cast<int>(plan.State()) << std::endl;
}
```
