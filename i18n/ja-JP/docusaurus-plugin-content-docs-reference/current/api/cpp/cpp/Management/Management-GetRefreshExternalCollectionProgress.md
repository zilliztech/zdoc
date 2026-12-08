---
title: "GetRefreshExternalCollectionProgress() | C++"
slug: /cpp/cpp/Management-GetRefreshExternalCollectionProgress
sidebar_label: "GetRefreshExternalCollectionProgress()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、外部コレクションのリフレッシュジョブの進捗状況を取得します。ジョブの完了をポーリングし、失敗理由を確認するために使用します。 | C++"
type: docx
token: X9AodAxugobD0Yxt7S9c27z9nNg
sidebar_position: 23
keywords: 
  - Zilliz Cloud
  - Milvus とは
  - Milvus データベース
  - Milvus Lite
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - GetRefreshExternalCollectionProgress()
  - cppv30
displayed_sidebar: cppSidebar

---

# GetRefreshExternalCollectionProgress()

この操作は、外部コレクションのリフレッシュジョブの進捗状況を取得します。ジョブの完了をポーリングし、失敗理由を確認するために使用します。

```cpp
Status GetRefreshExternalCollectionProgress(const GetRefreshExternalCollectionProgressRequest& request, GetRefreshExternalCollectionProgressResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = milvus::GetRefreshExternalCollectionProgressRequest()
    .WithJobID(job_id);
```

**リクエストメソッド：**

- `WithJobID(int64_t job_id)`

    `RefreshExternalCollection()` によって返されるリフレッシュジョブ ID を設定します。

- `SetJobID(int64_t job_id)`

    リフレッシュジョブの識別子を設定します。

**戻り値：**

*[Status](./Client-Status)*

操作が成功したかどうかを示す [Status](./Client-Status) を返します。リフレッシュジョブの情報は、レスポンスオブジェクトに含まれています。

- **response** (*GetRefreshExternalCollectionProgressResponse*)

    - **JobInfo** (*const RefreshExternalCollectionJobInfo&*)

        リフレッシュジョブの情報を取得します。以下のメンバーは `RefreshExternalCollectionJobInfo` に属します。
        詳細は [RefreshExternalCollectionJobInfo](./Management-RefreshExternalCollectionJobInfo) を参照してください。
**ERROR HANDLING:**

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

auto request = milvus::GetRefreshExternalCollectionProgressRequest()
    .WithJobID(job_id);
milvus::GetRefreshExternalCollectionProgressResponse response;
status = client->GetRefreshExternalCollectionProgress(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
