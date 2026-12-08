---
title: "Disconnect() | C++"
slug: /cpp/cpp/Client-Disconnect
sidebar_label: "Disconnect()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、クライアントとサーバー間の接続を閉じます。 | C++"
type: docx
token: Wom0dLES1ojjtKxa8OdckAK3n1C
sidebar_position: 6
keywords: 
  - Zilliz
  - milvus ベクトル データベース
  - milvus db
  - milvus ベクトル db
  - zilliz
  - zilliz cloud
  - cloud
  - Disconnect()
  - cppv30
displayed_sidebar: cppSidebar

---

# Disconnect()

この操作は、クライアントとサーバー間の接続を閉じます。

```cpp
Status Disconnect()
```

## リクエスト構文\{#request-syntax}

```cpp
auto status = client->Disconnect();
```

**リクエストメソッド:**

該当しません。この操作にはリクエストオブジェクトはありません。

**戻り値:**

*[Status](./Client-Status)*

成功したかどうかを確認するには、`status.IsOk()` を参照してください。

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

client->Disconnect();
```
