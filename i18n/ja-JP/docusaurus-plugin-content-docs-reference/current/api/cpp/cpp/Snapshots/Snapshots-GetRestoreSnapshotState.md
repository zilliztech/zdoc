---
title: "GetRestoreSnapshotState() | C++"
slug: /cpp/cpp/Snapshots-GetRestoreSnapshotState
sidebar_label: "GetRestoreSnapshotState()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、スナップショット復元ジョブの状態を取得します。復元の進行状況と失敗理由をポーリングする場合に使用します。 | C++"
type: docx
token: Utu5dQE8Eo1zD0xdoJccCAx0nnf
sidebar_position: 4
keywords: 
  - 動画検索
  - AI ハルシネーション
  - AI エージェント
  - セマンティック検索
  - zilliz
  - zilliz cloud
  - cloud
  - GetRestoreSnapshotState()
  - cppv30
displayed_sidebar: cppSidebar

---

# GetRestoreSnapshotState()

この操作では、スナップショット復元ジョブの状態を取得します。復元の進行状況と失敗理由をポーリングする場合に使用します。

```cpp
Status GetRestoreSnapshotState(const GetRestoreSnapshotStateRequest& request, GetRestoreSnapshotStateResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = milvus::GetRestoreSnapshotStateRequest()
    .WithJobID(job_id);
```

**リクエストメソッド:**

- `WithJobID(int64_t job_id)`

    ポーリングするスナップショット復元ジョブの ID を設定します。

- `SetJobID(int64_t job_id)`

    復元ジョブの識別子を設定します。

**戻り値:**

*[Status](./Client-Status)*

操作が成功したかどうかを示す [Status](./Client-Status) を返します。復元ジョブの情報は、レスポンスオブジェクトに格納されます。

- **response** (*GetRestoreSnapshotStateResponse*)

    - **JobInfo** (*const RestoreSnapshotJobInfo&*)

        復元ジョブの情報を取得します。
        詳細は [RestoreSnapshotJobInfo](./Snapshots-RestoreSnapshotJobInfo) を参照してください。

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

auto request = milvus::GetRestoreSnapshotStateRequest()
    .WithJobID(job_id);
milvus::GetRestoreSnapshotStateResponse response;
status = client->GetRestoreSnapshotState(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
