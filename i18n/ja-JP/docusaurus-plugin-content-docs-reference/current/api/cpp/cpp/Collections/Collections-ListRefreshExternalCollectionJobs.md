---
title: "ListRefreshExternalCollectionJobs() | C++"
slug: /cpp/cpp/Collections-ListRefreshExternalCollectionJobs
sidebar_label: "ListRefreshExternalCollectionJobs()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、外部コレクションのリフレッシュジョブを一覧表示します。履歴または実行中の外部コレクションリフレッシュアクティビティを確認する場合に使用します。 | C++"
type: docx
token: M9b1dFp2ioszBwxqFKUcs6gYn2e
sidebar_position: 40
keywords: 
  - Milvus データベース
  - Milvus ベクトルデータベース
  - Zilliz Cloud
  - Milvus とは
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - ListRefreshExternalCollectionJobs()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListRefreshExternalCollectionJobs()

この操作は、外部コレクションのリフレッシュジョブを一覧表示します。履歴または実行中の外部コレクションリフレッシュアクティビティを確認する場合に使用します。

```cpp
Status ListRefreshExternalCollectionJobs(const ListRefreshExternalCollectionJobsRequest& request, ListRefreshExternalCollectionJobsResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = milvus::ListRefreshExternalCollectionJobsRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name);
```

**リクエストメソッド：**

- `WithDatabaseName(const std::string& db_name)`

    対象データベース名を設定します。空の場合はデフォルトのデータベースが適用されます。

- `SetDatabaseName(const std::string& db_name)`

    対象データベース名を設定します。空の場合はデフォルトのデータベースを使用します。

- `WithCollectionName(const std::string& collection_name)`

    リフレッシュジョブを一覧表示するコレクションの名前を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

**戻り値：**

*[Status](./Client-Status)*

操作が成功したかどうかを示す [Status](./Client-Status) を返します。リフレッシュジョブの一覧は、**response** オブジェクトに格納されます。

- **response** (*ListRefreshExternalCollectionJobsResponse*)

    - **Jobs** (*const std::ベクトル&lt;RefreshExternalCollectionJobInfo&gt;&*)

        リフレッシュジョブを取得します。各エントリは、メンバーがそれぞれのページで説明されている `RefreshExternalCollectionJobInfo` です。
        詳細は、[RefreshExternalCollectionJobInfo](./Collections-RefreshExternalCollectionJobInfo) を参照してください。
**エラー処理：**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を介して報告されます。SDK は内部例外を非 OK の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。

## 例\{#example}

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::ListRefreshExternalCollectionJobsRequest();
milvus::ListRefreshExternalCollectionJobsResponse response;
status = client->ListRefreshExternalCollectionJobs(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
