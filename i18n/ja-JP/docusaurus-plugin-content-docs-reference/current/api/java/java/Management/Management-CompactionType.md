---
title: "CompactionType | Java"
slug: /java/java/Management-CompactionType
sidebar_label: "CompactionType"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この列挙型は、以下の定数を提供します。`getCompactionPlans()` および `listCompactionTasks()` から返される Compaction プランの種類を表します。public enum CompactionType | Java"
type: origin
token: shared-Management-CompactionType
sidebar_position: 49
displayed_sidebar: javaSidebar

---

# CompactionType

この列挙型は、以下の定数を提供します。`getCompactionPlans()` および `listCompactionTasks()` から返される Compaction プランの種類を表します。
```java
public enum CompactionType
```


**定数:**

- **Undefined**（0）

    Compaction の種類が設定されていません。

- **Merge**（2）

    小さいセグメントをより大きなセグメントに結合するマージ Compaction です。

- **Mix**（3）

    セグメントのマージと、そのデータへの Compaction を同時に実行するミックス Compaction です。

- **Single**（4）

    1つのセグメント内のデータに Compaction を実行する単一 Compaction です。

- **Minor**（5）

    小さいセグメントをマージするマイナー Compaction です。

- **Major**（6）

    セグメントをマージし、そのデータに Compaction を実行するメジャー Compaction です。

- **Level0Delete**（7）

    L0 セグメント内の削除操作を既存のデータセグメントにマージする L0 Compaction です。

- **Clustering**（8）

    クエリパフォーマンスを向上させるためにセグメントを再編成するクラスタリング Compaction です。

- **Sort**（9）

    セグメント内のデータを並べ替えるソート Compaction です。

- **PartitionKeySort**（10）

    パーティションキーでセグメントを並べ替える Compaction です。

- **ClusteringPartitionKeySort**（11）

    セグメントをクラスター化し、パーティションキーで並べ替える Compaction です。

- **BumpSchemaVersion**（12）

    セグメントのスキーマバージョンを引き上げる Compaction です。

## 例\{#example}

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
