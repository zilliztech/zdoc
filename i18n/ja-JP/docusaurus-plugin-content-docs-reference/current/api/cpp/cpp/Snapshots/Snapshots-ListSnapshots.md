---
title: "ListSnapshots() | C++"
slug: /cpp/cpp/Snapshots-ListSnapshots
sidebar_label: "ListSnapshots()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、コレクションのスナップショットを一覧表示します。利用可能な復元ポイントを確認するために使用します。 | C++"
type: docx
token: GJDKdgCbpoAxYkxpXygcdfFQnFe
sidebar_position: 6
keywords: 
  - knn
  - 画像検索
  - LLMs
  - 機械学習
  - zilliz
  - zilliz cloud
  - cloud
  - ListSnapshots()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListSnapshots()

この操作は、コレクションのスナップショットを一覧表示します。利用可能な復元ポイントを確認するために使用します。

```cpp
Status ListSnapshots(const ListSnapshotsRequest& request, ListSnapshotsResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = milvus::ListSnapshotsRequest()
    .WithDatabaseName("default")
    .WithCollectionName("book");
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

**戻り値:**

*[Status](./Client-Status)*

操作が成功したかどうかを示す [Status](./Client-Status) を返します。スナップショット名は、レスポンスオブジェクトに格納されます。

- **response** (*ListSnapshotsResponse*)

    - **Snapshots** (*const std::ベクトル&lt;std::string&gt;&*)

        スナップショット名を取得します。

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

auto request = milvus::ListSnapshotsRequest()
    .WithDatabaseName("default")
    .WithCollectionName("book");
milvus::ListSnapshotsResponse response;
status = client->ListSnapshots(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
