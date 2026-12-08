---
title: "CreateSnapshot() | C++"
slug: /cpp/cpp/Snapshots-CreateSnapshot
sidebar_label: "CreateSnapshot()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、コレクションのスナップショットを作成します。破壊的なメンテナンスや復元テストの前に使用してください。 | C++"
type: docx
token: S39Pd8SZ6oQ5dbxXS40cptWRnSf
sidebar_position: 1
keywords: 
  - 異常検知
  - sentence transformers
  - レコメンダーシステム
  - 情報検索
  - zilliz
  - zilliz cloud
  - cloud
  - CreateSnapshot()
  - cppv30
displayed_sidebar: cppSidebar

---

# CreateSnapshot()

この操作は、コレクションのスナップショットを作成します。破壊的なメンテナンスや復元テストの前に使用してください。

```cpp
Status CreateSnapshot(const CreateSnapshotRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = milvus::CreateSnapshotRequest()
    .WithDatabaseName("default")
    .WithCollectionName("book")
    .WithSnapshotName("snapshot_20260617")
    .WithDescription("before quarterly reindex")
    .WithCompactionProtectionSeconds(3600);
```

**リクエストメソッド:**

- `WithDatabaseName(const std::string& db_name)`

    コレクションを含むデータベースを設定します。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。

- `WithCollectionName(const std::string& collection_name)`

    スナップショットを作成するコレクションを設定します。

- `SetCollectionName(const std::string& collection_name)`

    対象のコレクション名を設定します。

- `WithSnapshotName(const std::string& snapshot_name)`

    作成するスナップショットの名前を設定します。

- `SetSnapshotName(const std::string& snapshot_name)`

    対象のスナップショット名を設定します。

- `WithDescription(const std::string& description)`

    スナップショットの説明（任意）を設定します。

- `SetDescription(const std::string& description)`

    スナップショットの説明を設定します。

- `WithCompactionProtectionSeconds(int64_t seconds)`

    Compaction がスナップショットに必要なデータを保持する期間を設定します。

- `SetCompactionProtectionSeconds(int64_t seconds)`

    Compaction の保護期間を秒単位で設定します。

**戻り値:**

*[Status](./Client-Status)*

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しでは例外はスローされません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。

## 例\{#example}

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::CreateSnapshotRequest()
    .WithDatabaseName("default")
    .WithCollectionName("book")
    .WithSnapshotName("snapshot_20260617")
    .WithDescription("before quarterly reindex")
    .WithCompactionProtectionSeconds(3600);
status = client->CreateSnapshot(request);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
