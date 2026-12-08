---
title: "DescribeSnapshot() | C++"
slug: /cpp/cpp/Snapshots-DescribeSnapshot
sidebar_label: "DescribeSnapshot()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作はスナップショットの情報を取得します。復元やクリーンアップの前に、スナップショットのメタデータを確認する際に使用します。 | C++"
type: docx
token: MjnKdyOXkoKD3exC7rUcXSCMnxe
sidebar_position: 2
keywords: 
  - ベクトル検索
  - knn アルゴリズム
  - HNSW
  - 非構造化データとは
  - zilliz
  - zilliz cloud
  - cloud
  - DescribeSnapshot()
  - cppv30
displayed_sidebar: cppSidebar

---

# DescribeSnapshot()

この操作はスナップショットの情報を取得します。復元やクリーンアップの前に、スナップショットのメタデータを確認する際に使用します。

```cpp
Status DescribeSnapshot(const DescribeSnapshotRequest& request, DescribeSnapshotResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = milvus::DescribeSnapshotRequest()
    .WithDatabaseName("default")
    .WithCollectionName("book")
    .WithSnapshotName("snapshot_20260617");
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

**戻り値:**

*[Status](./Client-Status)*

操作が成功したかどうかを示す [Status](./Client-Status) を返します。スナップショットのメタデータは response オブジェクトに格納されます。

- **response** (*DescribeSnapshotResponse*)

    - **CollectionName** (*const std::string&*)

        スナップショットが属するコレクションを取得します。

    - **CreateTs** (*int64_t*)

        スナップショットの作成タイムスタンプを取得します。

    - **Description** (*const std::string&*)

        スナップショットの説明を取得します。

    - **Name** (*const std::string&*)

        スナップショット名を取得します。

    - **PartitionNames** (*const std::ベクトル&lt;std::string&gt;&*)

        スナップショットに含まれるパーティション名を取得します。

    - **S3Location** (*const std::string&*)

        スナップショットの S3 ストレージロケーションを取得します。

**エラーハンドリング:**

- **[Status](./Client-Status)**

    失敗は返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を非 OK の [Status](./Client-Status) に変換します。パブリック API 呼び出しでは例外はスローされません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。

## 例\{#example}

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::DescribeSnapshotRequest()
    .WithDatabaseName("default")
    .WithCollectionName("book")
    .WithSnapshotName("snapshot_20260617");
milvus::DescribeSnapshotResponse response;
status = client->DescribeSnapshot(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
