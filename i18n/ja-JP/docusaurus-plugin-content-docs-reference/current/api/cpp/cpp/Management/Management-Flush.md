---
title: "Flush() | C++"
slug: /cpp/cpp/Management-Flush
sidebar_label: "Flush()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作はストリーミングデータをフラッシュし、セグメントをシールします。コレクションへのデータ挿入がすべて完了した後に呼び出すことを推奨します。 | C++"
type: docx
token: Ya3cdJkTNoGyqYxTXPMccOd8nun
sidebar_position: 7
keywords: 
  - Sparse vs Dense
  - Dense ベクトル
  - Hierarchical Navigable Small Worlds
  - Dense embedding
  - zilliz
  - zilliz cloud
  - cloud
  - Flush()
  - cppv30
displayed_sidebar: cppSidebar

---

# Flush()

この操作はストリーミングデータをフラッシュし、セグメントをシールします。コレクションへのデータ挿入がすべて完了した後に呼び出すことを推奨します。

```cpp
Status Flush(const FlushRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = FlushRequest()
    .WithDatabaseName(db_name)
    .WithCollectionNames(names)
    .WithWaitFlushedMs(ms);
```

**リクエストメソッド:**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合はデフォルトのデータベースが適用されます。

- `SetDatabaseName(const std::string& db_name)`

    コレクションが作成されるデータベース名を設定します。

- `WithCollectionNames(std::set<std::string>&& names)`

    コレクション名を設定します。

- `SetCollectionNames(std::set<std::string>&& names)`

    フラッシュするコレクション名を設定します。

- `AddCollectionName(const std::string& name)`

    フラッシュ対象のコレクション名を追加します。

- `WithWaitFlushedMs(int64_t ms)`

    フラッシュ処理の完了を待機する時間をミリ秒単位で設定します。デフォルト値は 0 です。`WaitFlushedMs` が 0 の場合、この操作は `GetFlushState()` を繰り返し呼び出して関連セグメントのステータスを確認し、すべてのセグメントがフラッシュされるまで待機することで、バッファーの永続化を保証します。`WaitFlushedMs` が 0 より大きい場合、指定時間経過後にループを終了し、タイムアウトを示すステータスを返します。

- `SetWaitFlushedMs(int64_t ms)`

    フラッシュ処理の完了を待機する時間をミリ秒単位で設定します。デフォルト値は 0 です。`WaitFlushedMs` が 0 の場合、この操作は `GetFlushState()` を繰り返し呼び出して関連セグメントのステータスを確認し、すべてのセグメントがフラッシュされるまで待機することで、バッファーの永続化を保証します。`WaitFlushedMs` が 0 より大きい場合、指定時間経過後にループを終了し、タイムアウトを示すステータスを返します。

**戻り値:**

*[Status](./Client-Status)*

`status.IsOk()` を確認して成功を判定します。

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しでは例外はスローされません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。[Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

// call flush() here just to persist the data so that indexnode can build index on a new segment
// Note: in practice, no need to call flush() manually since milvus automatically trigger flush actions
status = client->Flush(milvus::FlushRequest().AddCollectionName(collection_name));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
