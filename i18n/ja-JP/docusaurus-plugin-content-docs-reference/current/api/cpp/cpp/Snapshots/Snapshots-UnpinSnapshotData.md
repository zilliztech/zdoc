---
title: "UnpinSnapshotData() | C++"
slug: /cpp/cpp/Snapshots-UnpinSnapshotData
sidebar_label: "UnpinSnapshotData()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作はスナップショットデータのピン留めを解除します。TTL の期限が切れる前に、ピン留めされたデータが不要になった場合に使用します。 | C++"
type: docx
token: TfBadHlwqoakz4xzFOEchPpVnVd
sidebar_position: 9
keywords: 
  - AI Agent
  - semantic search
  - Anomaly Detection
  - sentence transformers
  - zilliz
  - zilliz cloud
  - cloud
  - UnpinSnapshotData()
  - cppv30
displayed_sidebar: cppSidebar

---

# UnpinSnapshotData()

この操作はスナップショットデータのピン留めを解除します。TTL の期限が切れる前に、ピン留めされたデータが不要になった場合に使用します。

```cpp
Status UnpinSnapshotData(const UnpinSnapshotDataRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = milvus::UnpinSnapshotDataRequest()
    .WithPinID(pin_id);
```

**リクエストメソッド:**

- `WithPinID(int64_t pin_id)`

    データのピン留めを解除するピンの ID を設定します。

- `SetPinID(int64_t pin_id)`

    ピンの識別子を設定します。

**戻り値:**

*[Status](./Client-Status)*

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を非 OK の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。

## 例\{#example}

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::UnpinSnapshotDataRequest()
    .WithPinID(pin_id);
status = client->UnpinSnapshotData(request);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
