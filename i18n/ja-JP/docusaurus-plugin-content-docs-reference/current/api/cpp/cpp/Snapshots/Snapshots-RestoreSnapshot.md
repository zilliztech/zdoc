---
title: "RestoreSnapshot() | C++"
slug: /cpp/cpp/Snapshots-RestoreSnapshot
sidebar_label: "RestoreSnapshot()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、スナップショットをターゲットコレクションに復元します。ソースを上書きせずに、復元済みのコレクションを作成する際に使用します。 | C++"
type: docx
token: Ym8fdBWGqobHIhx9NkHcwpmonce
sidebar_position: 8
keywords: 
  - オーディオ類似検索
  - Elastic ベクトルデータベース
  - Pinecone vs Milvus
  - Chroma vs Milvus
  - zilliz
  - zilliz cloud
  - cloud
  - RestoreSnapshot()
  - cppv30
displayed_sidebar: cppSidebar

---

# RestoreSnapshot()

この操作は、スナップショットをターゲットコレクションに復元します。ソースを上書きせずに、復元済みのコレクションを作成する際に使用します。

```cpp
Status RestoreSnapshot(const RestoreSnapshotRequest& request, RestoreSnapshotResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = milvus::RestoreSnapshotRequest()
    .WithSnapshotName("snapshot_20260617")
    .WithSourceDatabaseName("default")
    .WithSourceCollectionName("book")
    .WithTargetDatabaseName("default")
    .WithTargetCollectionName("book_restored");
```

**リクエストメソッド:**

- `WithSnapshotName(const std::string& snapshot_name)`

    復元するスナップショットを設定します。

- `SetSnapshotName(const std::string& snapshot_name)`

    復元するスナップショットの名前を設定します。

- `WithSourceDatabaseName(const std::string& db_name)`

    ソースデータベースを設定します。

- `SetSourceDatabaseName(const std::string& db_name)`

    ソースデータベース名を設定します。

- `WithSourceCollectionName(const std::string& collection_name)`

    ソースコレクションを設定します。

- `SetSourceCollectionName(const std::string& collection_name)`

    ソースコレクション名を設定します。

- `WithTargetDatabaseName(const std::string& db_name)`

    ターゲットデータベースを設定します。

- `SetTargetDatabaseName(const std::string& db_name)`

    ターゲットデータベース名を設定します。

- `WithTargetCollectionName(const std::string& collection_name)`

    ターゲットコレクションを設定します。

- `SetTargetCollectionName(const std::string& collection_name)`

    ターゲットコレクション名を設定します。

**戻り値:**

*[Status](./Client-Status)*

操作が成功したかどうかを示す [Status](./Client-Status) を返します。復元ジョブ ID はレスポンスオブジェクトに含まれます。

- **response** (*RestoreSnapshotResponse*)

    - **JobID** (*int64_t*)

        復元ジョブの識別子を取得します。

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

auto request = milvus::RestoreSnapshotRequest()
    .WithSnapshotName("snapshot_20260617")
    .WithSourceDatabaseName("default")
    .WithSourceCollectionName("book")
    .WithTargetDatabaseName("default")
    .WithTargetCollectionName("book_restored");
milvus::RestoreSnapshotResponse response;
status = client->RestoreSnapshot(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
