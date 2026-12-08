---
title: "RefreshLoad() | C++"
slug: /cpp/cpp/Management-RefreshLoad
sidebar_label: "RefreshLoad()"
beta: false
added_since: v2.6.3
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、QueryNode メモリ上のロード済みコレクションをリフレッシュします。大量のデータ取り込みや Compaction の後、ロード済みデータのビューを即座に最新の状態に追いつかせたい場合に使用します。 | C++"
type: docx
token: YI1BdnZOMoPSOMxjVMEcrrCwnWh
sidebar_position: 21
keywords: 
  - ベクトル類似検索
  - 近似最近傍探索
  - DiskANN
  - スパースベクトル
  - zilliz
  - zilliz cloud
  - cloud
  - RefreshLoad()
  - cppv30
displayed_sidebar: cppSidebar

---

# RefreshLoad()

この操作は、QueryNode メモリ上のロード済みコレクションをリフレッシュします。大量のデータ取り込みや Compaction の後、ロード済みデータのビューを即座に最新の状態に追いつかせたい場合に使用します。

```cpp
Status RefreshLoad(const RefreshLoadRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = RefreshLoadRequest()
    .WithCollectionName(collection_name)
    .WithSync(sync)
    .WithTimeoutMs(timeout_ms);
```

**リクエストメソッド:**

- `WithCollectionName(const std::string& collection_name)`

    リフレッシュするコレクション名を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベースを設定します。省略した場合は、デフォルトのデータベースが使用されます。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合は、デフォルトのデータベースを使用します。

- `WithSync(bool sync)`

    リフレッシュが完了するまで呼び出しをブロックするかどうかを制御します。デフォルトは `true` です。

- `SetSync(bool sync)`

    同期モードを設定します。デフォルト値は true です。true の場合はコレクションのリフレッシュが完了するまで待機します。false の場合はすぐに戻ります。

- `WithTimeoutMs(int64_t timeout_ms)`

    同期リフレッシュのタイムアウトをミリ秒単位で設定します。デフォルトは `60000` です。

- `SetTimeoutMs(int64_t timeout_ms)`

    タイムアウトをミリ秒単位で設定します。デフォルト値は 60000 ms です。Sync() が true の場合にのみ機能します。

**戻り値:**

*[Status](./Client-Status)*

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。無効なコレクション名、ロード状態の問題、タイムアウトによる失敗が発生した場合は、`status.Code()` と `status.Message()` を確認してください。詳細は [Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include <milvus/MilvusClientV2.h>
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->RefreshLoad(
    milvus::RefreshLoadRequest()
        .WithCollectionName("my_collection")
        .WithSync(true)
        .WithTimeoutMs(60000));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
