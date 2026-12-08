---
title: "DropSnapshot() | C++"
slug: /cpp/cpp/Snapshots-DropSnapshot
sidebar_label: "DropSnapshot()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作はスナップショットを削除します。不要になったスナップショットを削除する場合に使用します。 | C++"
type: docx
token: M582dy1WyoYIbuxtun0cEc8ln3d
sidebar_position: 3
keywords: 
  - スパースとデンス
  - 密ベクトル
  - 階層型ナビゲート可能スモールワールド
  - 密な埋め込み
  - zilliz
  - zilliz cloud
  - cloud
  - DropSnapshot()
  - cppv30
displayed_sidebar: cppSidebar

---

# DropSnapshot()

この操作はスナップショットを削除します。不要になったスナップショットを削除する場合に使用します。

```cpp
Status DropSnapshot(const DropSnapshotRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = milvus::DropSnapshotRequest()
    .WithDatabaseName("default")
    .WithCollectionName("book")
    .WithSnapshotName("snapshot_20260617");
```

**リクエストメソッド：**

- `WithDatabaseName(const std::string& db_name)`

    データベース名を設定します。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。

- `WithCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `SetCollectionName(const std::string& collection_name)`

    対象のコレクション名を設定します。

- `WithSnapshotName(const std::string& snapshot_name)`

    削除するスナップショット名を設定します。

- `SetSnapshotName(const std::string& snapshot_name)`

    対象のスナップショット名を設定します。

**戻り値：**

*[Status](./Client-Status)*

**エラー処理：**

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

auto request = milvus::DropSnapshotRequest()
    .WithDatabaseName("default")
    .WithCollectionName("book")
    .WithSnapshotName("snapshot_20260617");
status = client->DropSnapshot(request);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
