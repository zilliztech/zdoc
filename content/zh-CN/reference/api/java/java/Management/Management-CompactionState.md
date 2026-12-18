---
title: "CompactionState | Java"
slug: /java/java/Management-CompactionState
sidebar_label: "CompactionState"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "表示由 `getCompactionState()` 和 `getCompactionPlans()` 返回的 Compaction 作业的状态。 | Java"
type: origin
token: shared-Management-CompactionState
sidebar_position: 47
displayed_sidebar: javaSidebar

---

# CompactionState

表示由 `getCompactionState()` 和 `getCompactionPlans()` 返回的 Compaction 作业的状态。

```java
public enum CompactionState
```

**方法：**

- `getCode()`（*int*）

    返回 Compaction 状态的数字代码。

- `forNumber(int code)`（*CompactionState*）

    返回给定数字代码对应的规范 Compaction 状态。proto 枚举历史上将未定义值拼写为 `UndefiedState`；此查找会将其映射到 `UndefinedState`，以便与修正后的常量进行比较的调用方始终能够匹配。如果代码未知，则抛出 `IllegalArgumentException`。

**常量：**

- **UndefinedState**（0）

    Compaction 状态未定义。

- **UndefiedState**（0）

    **已弃用。** `UndefinedState` 的向后兼容别名。请改用 `UndefinedState`。

- **Executing**（1）

    Compaction 作业当前正在运行。

- **Completed**（2）

    Compaction 作业已完成。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.CompactionState;
import io.milvus.v2.service.utility.request.GetCompactionStateReq;
import io.milvus.v2.service.utility.response.GetCompactionStateResp;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN") // replace this with your token
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

GetCompactionStateResp resp = client.getCompactionState(GetCompactionStateReq.builder()
        .compactionID(compactionID)
        .build());
if (resp.getState() == CompactionState.Completed) {
    System.out.println("Compaction completed");
}
```
