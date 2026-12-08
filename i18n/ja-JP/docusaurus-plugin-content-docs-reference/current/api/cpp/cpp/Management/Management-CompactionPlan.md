---
title: "CompactionPlan | C++"
slug: /cpp/cpp/Management-CompactionPlan
sidebar_label: "CompactionPlan"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Compaction 応答に含まれる 1 つの Compaction タスクについて説明します。`CompactionPlan` には、タスクタイプとタスク状態の列挙型も含まれます。 | C++"
type: origin
token: shared-Management-CompactionPlan
displayed_sidebar: cppSidebar

---

# CompactionPlan

Compaction 応答に含まれる 1 つの Compaction タスクについて説明します。`CompactionPlan` には、タスクタイプとタスク状態の列挙型も含まれます。

```cpp
CompactionPlan();
CompactionPlan(const std::vector<int64_t>& segments, int64_t dst_segment);
CompactionPlan(std::vector<int64_t>&& segments, int64_t dst_segment);
```

**メソッド：**

- `const std::vector<int64_t>& SourceSegments() const`

    ソースセグメント ID を返します。

- `void SetSourceSegments(const std::vector<int64_t>& segments)`

    ソースセグメント ID を設定します。

- `void SetSourceSegments(std::vector<int64_t>&& segments)`

    ソースセグメント ID を設定します。ベクトルは右辺値参照として渡されます。

- `int64_t DestinySegemnt() const`

    レガシー Compaction API の単一の宛先セグメント ID を返します。詳細なタスクでは、`Targets()` の使用を推奨します。

- `void SetDestinySegemnt(int64_t id)`

    宛先セグメント ID を設定します。

- `int64_t PlanId() const`

    サーバー側の Compaction タスク識別子を返します。

- `void SetPlanId(int64_t plan_id)`

    サーバー側の Compaction タスク識別子を設定します。

- `int64_t TriggerId() const`

    Compaction トリガー ID を返します。

- `void SetTriggerId(int64_t trigger_id)`

    Compaction トリガー ID を設定します。

- `int64_t CollectionId() const`

    コレクション ID を返します。

- `void SetCollectionId(int64_t collection_id)`

    コレクション ID を設定します。

- `int64_t PartitionId() const`

    パーティション ID を返します。

- `void SetPartitionId(int64_t partition_id)`

    パーティション ID を設定します。

- `const std::string& Channel() const`

    このタスクで処理されるチャネルを返します。

- `void SetChannel(const std::string& channel)`

    このタスクで処理されるチャネルを設定します。

- `CompactionType Type() const`

    Compaction タイプを返します。

- `void SetType(CompactionType type)`

    Compaction タイプを設定します。

- `CompactionTaskState State() const`

    タスク状態を返します。

- `void SetState(CompactionTaskState state)`

    タスク状態を設定します。

- `const std::string& FailureReason() const`

    失敗理由を返します。タスクが失敗していない場合は、空の文字列を返します。

- `void SetFailureReason(const std::string& failure_reason)`

    失敗理由を設定します。

- `const std::vector<int64_t>& Targets() const`

    出力セグメントセット全体を返します。

- `void SetTargets(const std::vector<int64_t>& targets)`

    出力セグメントセットを設定します。

- `void SetTargets(std::vector<int64_t>&& targets)`

    出力セグメントセットを設定します。ベクトルは右辺値参照として渡されます。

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

**定数：**

- **UNDEFINED** (0)

    サーバーからタイプが提供されませんでした。

- **MERGE** (2)

    セグメントをマージします。

- **MIX** (3)

    混合 Compaction を実行します。

- **SINGLE** (4)

    1 つのセグメントに対して Compaction を実行します。

- **MINOR** (5)

    マイナー Compaction を実行します。

- **MAJOR** (6)

    メジャー Compaction を実行します。

- **LEVEL0_DELETE** (7)

    Level-0 の削除レコードを適用します。

- **CLUSTERING** (8)

    ベクトルクラスタリング Compaction を実行します。

- **SORT** (9)

    データソート Compaction を実行します。

- **PARTITION_KEY_SORT** (10)

    パーティションキーでデータをソートします。

- **CLUSTERING_PARTITION_KEY_SORT** (11)

    クラスタリングとパーティションキーによるソートを組み合わせます。

- **BUMP_SCHEMA_VERSION** (12)

    スキーマバージョンを上げます。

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

**定数：**

- **UNKNOWN** (0)

    サーバーから状態が提供されませんでした。

- **EXECUTING** (1)

    タスクは実行中です。

- **PIPELINING** (2)

    タスクは作業をパイプライン処理しています。

- **COMPLETED** (3)

    タスクは正常に完了しました。

- **FAILED** (4)

    タスクは失敗しました。`FailureReason()` を参照してください。

- **TIMEOUT** (5)

    タスクはタイムアウトしました。

- **ANALYZING** (6)

    タスクは入力データを分析しています。

- **INDEXING** (7)

    タスクはインデックスを構築しています。

- **CLEANED** (8)

    一時的なタスクリソースがクリーンアップされました。

- **META_SAVED** (9)

    タスクメタデータが保存されました。

- **STATISTIC** (10)

    タスクは統計情報を収集しています。

## 例\{#example}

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
