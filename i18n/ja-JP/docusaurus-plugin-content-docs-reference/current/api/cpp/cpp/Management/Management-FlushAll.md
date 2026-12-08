---
title: "FlushAll() | C++"
slug: /cpp/cpp/Management-FlushAll
sidebar_label: "FlushAll()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、データベース内のすべてのコレクションの挿入バッファーをフラッシュします。永続化された書き込みを必要とするバックアップや検証ワークフローを実行する前に使用してください。 | C++"
type: docx
token: UbjxdApcFonLD4xmm9fcJI2knKd
sidebar_position: 8
keywords: 
  - milvus データベース
  - milvus lite
  - milvus benchmark
  - managed milvus
  - zilliz
  - zilliz cloud
  - cloud
  - FlushAll()
  - cppv30
displayed_sidebar: cppSidebar

---

# FlushAll()

この操作は、データベース内のすべてのコレクションの挿入バッファーをフラッシュします。永続化された書き込みを必要とするバックアップや検証ワークフローを実行する前に使用してください。

```cpp
Status FlushAll(const FlushAllRequest& request, FlushAllResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = milvus::FlushAllRequest()
    .WithDatabaseName("default")
    .WithWaitFlushedMs(60000);
```

**リクエストメソッド:**

- `WithDatabaseName(const std::string& db_name)`

    フラッシュ対象のコレクションが含まれるデータベースを指定します。

- `SetDatabaseName(const std::string& db_name)`

    コレクションをフラッシュするデータベース名を設定します。

- `WithWaitFlushedMs(int64_t wait_flushed_ms)`

    すべてのフラッシュ操作が完了するまでの待機時間を設定します。0 を指定すると無期限に待機します。

- `SetWaitFlushedMs(int64_t ms)`

    flush-all アクションが完了するまでの待機時間をミリ秒単位で設定します。デフォルト値は 0 で、無期限に待機することを意味します。

**戻り値:**

*[Status](./Client-Status)*

操作が成功したかどうかを示す [Status](./Client-Status) を返します。flush-all タイムスタンプはレスポンスオブジェクトに含まれます。

- **response** (*FlushAllResponse*)

    - **FlushAllTs** (*uint64_t*)

        flush-all タイムスタンプを取得します。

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

auto request = milvus::FlushAllRequest()
    .WithDatabaseName("default")
    .WithWaitFlushedMs(60000);
milvus::FlushAllResponse response;
status = client->FlushAll(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

