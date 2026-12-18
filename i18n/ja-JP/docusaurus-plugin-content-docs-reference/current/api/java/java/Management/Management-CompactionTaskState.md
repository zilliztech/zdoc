---
title: "CompactionTaskState | Java"
slug: /java/java/Management-CompactionTaskState
sidebar_label: "CompactionTaskState"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "これは、以下の定数を提供する列挙型です。`getCompactionPlans()` および `listCompactionTasks()` によって返される Compaction プランの状態を表します。public enum CompactionTaskState | Java"
type: origin
token: shared-Management-CompactionTaskState
sidebar_position: 48
displayed_sidebar: javaSidebar

---

# CompactionTaskState

これは、以下の定数を提供する列挙型です。`getCompactionPlans()` および `listCompactionTasks()` によって返される Compaction プランの状態を表します。
```java
public enum CompactionTaskState
```


**定数：**

- **Unknown** (0)

    Compaction タスクの状態は設定されていません。

- **Executing** (1)

    Compaction タスクは実行中です。

- **Pipelining** (2)

    Compaction タスクはパイプラインで待機しています。

- **Completed** (3)

    Compaction タスクは完了しました。

- **Failed** (4)

    Compaction タスクは失敗しました。

- **Timeout** (5)

    Compaction タスクはタイムアウトしました。

- **Analyzing** (6)

    Compaction タスクはセグメントを分析しています。

- **Indexing** (7)

    Compaction タスクはインデックスを構築しています。

- **Cleaned** (8)

    Compaction タスクはクリーンアップされました。

- **MetaSaved** (9)

    Compaction タスクのメタデータが保存されました。

- **Statistic** (10)

    Compaction タスクは統計情報を収集しています。

## 例\{#example}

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
