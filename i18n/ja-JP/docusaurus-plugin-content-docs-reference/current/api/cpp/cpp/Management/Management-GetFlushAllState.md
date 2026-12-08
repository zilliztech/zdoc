---
title: "GetFlushAllState() | C++"
slug: /cpp/cpp/Management-GetFlushAllState
sidebar_label: "GetFlushAllState()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、flush-all 操作が完了したかどうかを確認します。最初の flush リクエストとは別に完了状態をポーリングする必要がある場合に使用します。 | C++"
type: docx
token: TBtpd6bsLoelhbx2iXDccaVDnqe
sidebar_position: 11
keywords: 
  - オーディオ類似検索
  - エラスティックベクトルデータベース
  - Pinecone vs Milvus
  - Chroma vs Milvus
  - zilliz
  - zilliz cloud
  - cloud
  - GetFlushAllState()
  - cppv30
displayed_sidebar: cppSidebar

---

# GetFlushAllState()

この操作は、flush-all 操作が完了したかどうかを確認します。最初の flush リクエストとは別に完了状態をポーリングする場合に使用します。

```cpp
Status GetFlushAllState(const GetFlushAllStateRequest& request, GetFlushAllStateResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = milvus::GetFlushAllStateRequest()
    .WithDatabaseName("default")
    .WithFlushAllTs(flush_all_ts);
```

**リクエストメソッド:**

- `WithDatabaseName(const std::string& db_name)`

    元の flush-all 操作で使用するデータベースを指定します。

- `SetDatabaseName(const std::string& db_name)`

    コレクションを flush するデータベース名を設定します。

- `WithFlushAllTs(uint64_t flush_all_ts)`

    `FlushAll()` が返すタイムスタンプを設定します。

- `SetFlushAllTs(uint64_t flush_all_ts)`

    FlushAll() が返す flush-all タイムスタンプを設定します。

**戻り値:**

*[Status](./Client-Status)*

操作が成功したかどうかを示す [Status](./Client-Status) を返します。flush-all 操作が完了したかどうかは、レスポンスオブジェクトに格納されます。

- **response** (*GetFlushAllStateResponse*)

    - **Flushed** (*bool*)

        flush-all 操作が完了したかどうかを示します。

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を非 OK の [Status](./Client-Status) に変換します。パブリック API 呼び出しでは例外はスローされません。失敗の詳細を確認するには、`status.IsOk()` と `status.Message()` を参照してください。

## 例\{#example}

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::GetFlushAllStateRequest()
    .WithDatabaseName("default")
    .WithFlushAllTs(flush_all_ts);
milvus::GetFlushAllStateResponse response;
status = client->GetFlushAllState(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
