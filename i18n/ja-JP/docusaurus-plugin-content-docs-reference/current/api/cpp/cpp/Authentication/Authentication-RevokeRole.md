---
title: "RevokeRole() | C++"
slug: /cpp/cpp/Authentication-RevokeRole
sidebar_label: "RevokeRole()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、ユーザーからロールを取り消します。 | C++"
type: docx
token: EyJ4d9M4joZE3WxIoIac1hTNnng
sidebar_position: 19
keywords: 
  - 類似検索
  - マルチモーダルRAG
  - LLM幻覚
  - ハイブリッド検索
  - zilliz
  - zilliz cloud
  - cloud
  - RevokeRole()
  - cppv30
displayed_sidebar: cppSidebar

---

# RevokeRole()

この操作は、ユーザーからロールを取り消します。

```cpp
Status RevokeRole(const RevokeRoleRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = RevokeRoleRequest()
    .WithUserName(name)
    .WithRoleName(name);
```

**リクエストメソッド:**

- `WithUserName(const std::string& name)`

    この操作の対象となるユーザー名を設定します。

- `SetUserName(const std::string& name)`

    ユーザー名を設定し、このユーザーにロールを付与します。

- `WithRoleName(const std::string& name)`

    取り消すロール名を設定します。

- `SetRoleName(const std::string& name)`

    ロール名を設定します。

**戻り値:**

*[Status](./Client-Status)*

`status.IsOk()` を確認して、成功したかどうかを判断します。

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を非 OK の [Status](./Client-Status) に変換します。パブリック API 呼び出しでは例外はスローされません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。詳細は、[Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->RevokeRole(
    milvus::RevokeRoleRequest()
        .WithUserName(user_name)
        .WithRoleName(role_name)
);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
