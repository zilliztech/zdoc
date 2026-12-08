---
title: "ListRestoreSnapshotJobs() | C++"
slug: /cpp/cpp/Snapshots-ListRestoreSnapshotJobs
sidebar_label: "ListRestoreSnapshotJobs()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、スナップショットのリストアジョブを一覧表示します。リストアの履歴や実行中のリストア操作を確認する際に使用します。 | C++"
type: docx
token: ObE8dlNmooAuRQxQnyEci9RInxH
sidebar_position: 5
keywords: 
  - Zilliz Cloud
  - milvus とは
  - milvus データベース
  - milvus lite
  - zilliz
  - zilliz cloud
  - クラウド
  - ListRestoreSnapshotJobs()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListRestoreSnapshotJobs()

この操作は、スナップショットのリストアジョブを一覧表示します。リストアの履歴や実行中のリストア操作を確認する際に使用します。

```cpp
Status ListRestoreSnapshotJobs(const ListRestoreSnapshotJobsRequest& request, ListRestoreSnapshotJobsResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = milvus::ListRestoreSnapshotJobsRequest()
    .WithDatabaseName("default")
    .WithCollectionName("book_restored");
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

**戻り値：**

*[Status](./Client-Status)*

操作が成功したかどうかを示す [Status](./Client-Status) を返します。リストアジョブの一覧は、レスポンスオブジェクトに格納されます。

- **response** (*ListRestoreSnapshotJobsResponse*)

    - **Jobs** (*const std::ベクトル&lt;RestoreSnapshotJobInfo&gt;&*)

        リストアジョブを取得します。
        詳細は [RestoreSnapshotJobInfo](./Snapshots-RestoreSnapshotJobInfo) を参照してください。

**エラー処理：**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。

## 例\{#example}

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::ListRestoreSnapshotJobsRequest()
    .WithDatabaseName("default")
    .WithCollectionName("book_restored");
milvus::ListRestoreSnapshotJobsResponse response;
status = client->ListRestoreSnapshotJobs(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
