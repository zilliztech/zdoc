---
title: "CompactionType | Java"
slug: /java/java/Management-CompactionType
sidebar_label: "CompactionType"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "这是一个枚举，提供以下常量。它描述由 `getCompactionPlans()` 和 `listCompactionTasks()` 返回的 Compaction 计划的类型。public enum CompactionType | Java"
type: origin
token: shared-Management-CompactionType
sidebar_position: 49
displayed_sidebar: javaSidebar

---

# CompactionType

这是一个枚举，提供以下常量。它描述由 `getCompactionPlans()` 和 `listCompactionTasks()` 返回的 Compaction 计划的类型。
```java
public enum CompactionType
```


**常量：**

- **Undefined**（0）

    Compaction 类型未设置。

- **Merge**（2）

    合并 Compaction 会将小 Segment 合并为较大的 Segment。

- **Mix**（3）

    混合 Compaction 会合并 Segment，并同时对其数据执行 Compaction。

- **Single**（4）

    单一 Compaction 在一个 Segment 内对数据执行 Compaction。

- **Minor**（5）

    次要 Compaction 会合并小 Segment。

- **Major**（6）

    主要 Compaction 会合并 Segment 并对其数据执行 Compaction。

- **Level0Delete**（7）

    L0 Compaction 会将 L0 Segment 中的删除操作合并到现有数据 Segment 中。

- **Clustering**（8）

    聚类 Compaction 会重新组织 Segment 以提高查询性能。

- **Sort**（9）

    排序 Compaction 会对 Segment 内的数据进行排序。

- **PartitionKeySort**（10）

    按 Partition key 对 Segment 进行排序的 Compaction。

- **ClusteringPartitionKeySort**（11）

    对 Segment 进行聚类并按 Partition key 排序的 Compaction。

- **BumpSchemaVersion**（12）

    提升 Segment 的 Schema 版本的 Compaction。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.CompactionPlan;
import io.milvus.v2.common.CompactionType;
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
    if (plan.getCompactionType() == CompactionType.Merge) {
        System.out.println("Merge compaction plan: " + plan.getPlanId());
    }
}
```
