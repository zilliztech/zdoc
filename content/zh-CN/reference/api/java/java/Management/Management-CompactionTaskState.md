---
title: "CompactionTaskState | Java"
slug: /java/java/Management-CompactionTaskState
sidebar_label: "CompactionTaskState"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "这是一个枚举，提供以下常量。它描述由 `getCompactionPlans()` 和 `listCompactionTasks()` 返回的 Compaction 计划的状态。public enum CompactionTaskState | Java"
type: origin
token: shared-Management-CompactionTaskState
sidebar_position: 48
displayed_sidebar: javaSidebar

---

# CompactionTaskState

这是一个枚举，提供以下常量。它描述由 `getCompactionPlans()` 和 `listCompactionTasks()` 返回的 Compaction 计划的状态。
```java
public enum CompactionTaskState
```


**常量：**

- **Unknown**（0）

    Compaction 任务状态未设置。

- **Executing**（1）

    Compaction 任务正在执行。

- **Pipelining**（2）

    Compaction 任务正在流水线中等待。

- **Completed**（3）

    Compaction 任务已完成。

- **Failed**（4）

    Compaction 任务已失败。

- **Timeout**（5）

    Compaction 任务已超时。

- **Analyzing**（6）

    Compaction 任务正在分析 Segment。

- **Indexing**（7）

    Compaction 任务正在构建索引。

- **Cleaned**（8）

    Compaction 任务已清理。

- **MetaSaved**（9）

    Compaction 任务元数据已保存。

- **Statistic**（10）

    Compaction 任务正在收集统计信息。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.CompactionPlan;
import io.milvus.v2.common.CompactionTaskState;
import io.milvus.v2.service.utility.request.GetCompactionPlansReq;
import io.milvus.v2.service.utility.response.GetCompactionPlansResp;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN") // replace this with your token
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

GetCompactionPlansResp resp = client.getCompactionPlans(GetCompactionPlansReq.builder()
        .compactionID(compactionID)
        .build());
for (CompactionPlan plan : resp.getPlans()) {
    if (plan.getState() == CompactionTaskState.Completed) {
        System.out.println("Compaction task completed: " + plan.getPlanId());
    }
}
```
