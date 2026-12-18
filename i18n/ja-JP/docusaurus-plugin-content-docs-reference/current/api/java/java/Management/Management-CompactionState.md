---
title: "CompactionState | Java"
slug: /java/java/Management-CompactionState
sidebar_label: "CompactionState"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "`getCompactionState()` および `getCompactionPlans()` から返される Compaction ジョブの状態を表します。 | Java"
type: origin
token: shared-Management-CompactionState
sidebar_position: 47
displayed_sidebar: javaSidebar

---

# CompactionState

`getCompactionState()` および `getCompactionPlans()` から返される Compaction ジョブの状態を表します。

```java
public enum CompactionState
```

**メソッド：**

- `getCode()` (*int*)

    Compaction 状態の数値コードを返します。

- `forNumber(int code)` (*CompactionState*)

    指定された数値コードに対応する正規の Compaction 状態を返します。proto 列挙型では、未定義の値が従来から `UndefiedState` と表記されています。このルックアップでは、その値を `UndefinedState` にマップするため、修正後の定数と比較する利用側は常に一致します。コードが不明な場合は、`IllegalArgumentException` をスローします。

**定数：**

- **UndefinedState** (0)

    Compaction 状態は未定義です。

- **UndefiedState** (0)

    **非推奨。** `UndefinedState` の後方互換性のあるエイリアスです。代わりに `UndefinedState` を使用してください。

- **Executing** (1)

    Compaction ジョブは現在実行中です。

- **Completed** (2)

    Compaction ジョブは完了しました。

## 例\{#example}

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
