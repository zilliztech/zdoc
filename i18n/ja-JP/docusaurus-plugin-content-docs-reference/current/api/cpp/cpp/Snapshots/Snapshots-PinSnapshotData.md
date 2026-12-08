---
title: "PinSnapshotData() | C++"
slug: /cpp/cpp/Snapshots-PinSnapshotData
sidebar_label: "PinSnapshotData()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、time-to-live（TTL）ウィンドウの間、スナップショットデータをピン留めします。復元または外部コピーのワークフロー中にスナップショットデータを利用可能な状態に保つために使用します。 | C++"
type: docx
token: Yblkdh1ynoi4Igxu4wac3Jdvn1g
sidebar_position: 7
keywords: 
  - 異常検知
  - sentence transformers
  - レコメンダーシステム
  - 情報検索
  - zilliz
  - zilliz cloud
  - cloud
  - PinSnapshotData()
  - cppv30
displayed_sidebar: cppSidebar

---

# PinSnapshotData()

この操作は、指定した有効期間（TTL）の間、スナップショットデータをピン留めします。復元や外部コピーのワークフロー中にスナップショットデータを利用可能な状態に保つために使用します。

```cpp
Status PinSnapshotData(const PinSnapshotDataRequest& request, PinSnapshotDataResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = milvus::PinSnapshotDataRequest()
    .WithDatabaseName("default")
    .WithCollectionName("book")
    .WithSnapshotName("snapshot_20260617")
    .WithTtlSeconds(86400);
```

**リクエストメソッド:**

- `WithDatabaseName(const std::string& db_name)`

    データベース名を設定します。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。

- `WithCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `SetCollectionName(const std::string& collection_name)`

    対象のコレクション名を設定します。

- `WithSnapshotName(const std::string& snapshot_name)`

    スナップショット名を設定します。

- `SetSnapshotName(const std::string& snapshot_name)`

    対象のスナップショット名を設定します。

- `WithTtlSeconds(int64_t ttl_seconds)`

    スナップショットデータのピン留め期間を設定します。

- `SetTtlSeconds(int64_t ttl_seconds)`

    ピン留めの TTL を秒単位で設定します。

**戻り値:**

*[Status](./Client-Status)*

操作が成功したかどうかを示す [Status](./Client-Status) を返します。ピン ID はレスポンスオブジェクトに含まれます。

- **response** (*PinSnapshotDataResponse*)

    - **PinID** (*int64_t*)

        ピン留めされたデータのピン識別子を取得します。

**エラー処理:**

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

auto request = milvus::PinSnapshotDataRequest()
    .WithDatabaseName("default")
    .WithCollectionName("book")
    .WithSnapshotName("snapshot_20260617")
    .WithTtlSeconds(86400);
milvus::PinSnapshotDataResponse response;
status = client->PinSnapshotData(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
