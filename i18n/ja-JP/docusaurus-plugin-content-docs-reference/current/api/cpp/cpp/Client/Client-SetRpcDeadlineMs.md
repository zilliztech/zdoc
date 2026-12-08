---
title: "SetRpcDeadlineMs() | C++"
slug: /cpp/cpp/Client-SetRpcDeadlineMs
sidebar_label: "SetRpcDeadlineMs()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、各 RPC 呼び出しのタイムアウト値をミリ秒単位で変更します。 | C++"
type: docx
token: Ff8gdJFLKoKfACxQXBxcK6mmnNf
sidebar_position: 12
keywords: 
  - AI エージェント
  - セマンティック検索
  - 異常検知
  - sentence transformers
  - zilliz
  - zilliz cloud
  - クラウド
  - SetRpcDeadlineMs()
  - cppv30
displayed_sidebar: cppSidebar

---

# SetRpcDeadlineMs()

この操作は、各 RPC 呼び出しのタイムアウト値をミリ秒単位で変更します。

```cpp
Status SetRpcDeadlineMs(uint64_t timeout_ms)
```

**パラメーター:**

- **timeout_ms** (*uint64_t*)

    タイムアウト時間をミリ秒単位で設定します。

## リクエスト構文\{#request-syntax}

```cpp
auto status = client->SetRpcDeadlineMs(timeout_ms);
```

**リクエストメソッド:**

該当しません。この操作は `timeout_ms` を直接受け取るため、リクエストビルダーメソッドはありません。

**戻り値:**

*[Status](./Client-Status)*

`status.IsOk()` を確認して、処理の成否を判定します。

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しでは例外はスローされません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。詳細は、[Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

// set timeout value for each rpc call
client->SetRpcDeadlineMs(1000);
```
