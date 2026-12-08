---
title: "LoadPartitions() | C++"
slug: /cpp/cpp/Partitions-LoadPartitions
sidebar_label: "LoadPartitions()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、1 つのコレクション内の指定したパーティションのデータをクエリノードにロードします。 | C++"
type: docx
token: AtwgdHq42oYSt7xJrO7c8ZGUnqc
sidebar_position: 6
keywords: 
  - ニューラルネットワーク
  - ディープラーニング
  - ナレッジベース
  - 自然言語処理
  - zilliz
  - zilliz cloud
  - cloud
  - LoadPartitions()
  - cppv30
displayed_sidebar: cppSidebar

---

# LoadPartitions()

この操作は、1 つのコレクション内の指定したパーティションのデータをクエリノードにロードします。

```cpp
Status LoadPartitions(const LoadPartitionsRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = LoadPartitionsRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithPartitionNames(partition_names)
    .WithSync(sync)
    .WithReplicaNum(replica_num)
    .WithTimeoutMs(timeout_ms)
    .WithRefresh(refresh)
    .WithLoadFields(load_fields)
    .WithSkipDynamicField(skip_dynamic_field)
    .WithTargetResourceGroups(target_resource_groups)
    .WithLoadPriority(load_priority);
```

**リクエストメソッド:**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合はデフォルトのデータベースが適用されます。

- `SetDatabaseName(const std::string& db_name)`

    コレクションが作成されるデータベース名を設定します。

- `WithCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `WithPartitionNames(const std::set<std::string>& partition_names)`

    パーティション名を設定します。

- `SetPartitionNames(const std::set<std::string>& partition_names)`

    パーティション名を設定します。

- `AddPartitionName(const std::string& partition_name)`

    ロード対象のパーティションを追加します。

- `WithSync(bool sync)`

    同期モードを設定します。デフォルト値は **True** です。

    - **True**: コレクションが完全にロードされるまで待機します。

    - **False**: コレクションのロードが完了しているかどうかに関係なく、すぐに戻ります。

- `SetSync(bool sync)`

    同期モードを設定します。デフォルト値は true です。true の場合、パーティションが完全にロードされるまで待機します。false の場合、パーティションが完全にロードされているかどうかに関係なく、すぐに戻ります。

- `WithReplicaNum(int64_t replica_num)`

    レプリカ数を設定します。

- `SetReplicaNum(int64_t replica_num)`

    レプリカ数を設定します。

- `WithTimeoutMs(int64_t timeout_ms)`

    タイムアウトをミリ秒単位で設定します。デフォルト値は 60000 ms です。このパラメーターは、この操作が同期モードで実行される場合にのみ有効です。

    `TimeoutMs` が 0 に設定されている場合、この操作は `GetLoadingProgress()` を繰り返し呼び出して、コレクションがメモリに完全にロードされるまでロード状態を確認します。`TimeoutMs` が 0 より大きい場合、この操作は指定した期間が経過した後にループを終了し、タイムアウトを示すステータスを返します。

- `SetTimeoutMs(int64_t timeout_ms)`

    タイムアウトをミリ秒単位で設定します。デフォルト値は 60000 ms です。Sync() が true の場合にのみ機能します。TimeoutMs が 0 の場合は、コレクションがメモリに完全にロードされるまで、LoadPartitions() が GetLoadingProgress() を呼び出してロード状態を確認します。TimeoutMs が 0 より大きい場合は、一定の時間が経過すると LoadPartitions() がループを終了し、処理がタイムアウトしたことを示すステータスを返します。

- `WithRefresh(bool refresh)`

    リフレッシュオプションを設定します。このパラメーターは、バルクインポートインターフェースによって新しいセグメントが生成された場合に有効になります。

    - **True**: バルクインポートインターフェースで新たに生成されたセグメントをロードします。

    - **False**: バルクインポートインターフェースで新たに生成されたセグメントを無視します。

- `SetRefresh(bool refresh)`

    リフレッシュオプションを設定します。バルクインポートインターフェースによって新しいセグメントが生成された場合に有効になります。True の場合、バルクインポートインターフェースで新たに生成されたセグメントをロードします。False の場合、バルクインポートインターフェースで新たに生成されたセグメントを無視します。

- `WithLoadFields(const std::set<std::string>& load_fields)`

    ロードするフィールド名を設定します。

- `SetLoadFields(const std::set<std::string>& load_fields)`

    ロードするフィールドを設定します。

- `AddLoadField(const std::string& load_field)`

    ロードするフィールド名を追加します。

- `WithSkipDynamicField(bool skip_dynamic_field)`

    動的フィールドオプションをスキップするかどうかを設定します。

- `SetSkipDynamicField(bool skip_dynamic_field)`

    動的フィールドをスキップするオプションを設定します。

- `WithTargetResourceGroups(const std::set<std::string>& target_resource_groups)`

    ターゲットリソースグループを設定します。空の場合、パーティションデータはデフォルトのリソースグループにロードされます。

- `SetTargetResourceGroups(const std::set<std::string>& target_resource_groups)`

    ターゲットリソースグループを設定します。target_resource_groups が空の場合、デフォルトのリソースグループにロードされます。

- `AddTargetResourceGroups(const std::string& target_resource_group)`

    ターゲットリソースグループを追加します。

- `WithLoadPriority(const std::string& load_priority)`

    パーティションのロード優先度を設定します。低優先度を選択するには `"low"` を設定します。その他の値（`"high"` を含む）は、デフォルトで高優先度になります。

- `SetLoadPriority(const std::string& load_priority)`

    ロード優先度を設定します。パーティションのロード優先度です。低優先度を選択するには "low" を設定します。その他の値（"high" を含む）はすべてデフォルトで高優先度になります。

**戻り値:**

*[Status](./Client-Status)*

`status.IsOk()` を確認して成功を判定します。

**エラーハンドリング：**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しでは、例外はスローされません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。[Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->LoadPartitions(
    milvus::LoadPartitionsRequest()
        .WithCollectionName("my_collection")
        .AddPartitionName("partition_1")
        .AddPartitionName("partition_2")
        .WithSync(true));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
