---
title: "AlterRole() | C++"
slug: /cpp/cpp/Authentication-AlterRole
sidebar_label: "AlterRole()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、ロールの説明を更新します。 | C++"
type: docx
token: HkRQd5kF5om421xNwSmcoaz3nxb
sidebar_position: 2
keywords: 
  - milvus ベクトル データベース
  - milvus db
  - milvus ベクトル db
  - Zilliz Cloud
  - zilliz
  - zilliz cloud
  - cloud
  - AlterRole()
  - cppv30
displayed_sidebar: cppSidebar

---

# AlterRole()

この操作は、ロールの説明を更新します。

```cpp
Status AlterRole(const AlterRoleRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = AlterRoleRequest()
    .WithRoleName(role_name)
    .WithDescription(description);
```

**リクエストメソッド:**

- `WithRoleName(const std::string& role_name)`

    ロールの名前を設定します。

- `SetRoleName(const std::string& role_name)`

    ロール名を設定します。

- `WithDescription(const std::string& description)`

    ロールの説明を設定します。

- `SetDescription(const std::string& description)`

    ロールの説明を設定します。

**戻り値:**

*[Status](./Client-Status)*

成功したことを確認するには、`status.IsOk()` を確認してください。

**エラー処理：**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を非 OK の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細を確認するには、`status.IsOk()` と `status.Message()` を調べてください。詳細は、[Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->AlterRole(
    milvus::AlterRoleRequest()
        .WithRoleName(role_name)
        .WithDescription(description)
);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
