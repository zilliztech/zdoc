---
title: "CreatePrivilegeGroup() | C++"
slug: /cpp/cpp/Authentication-CreatePrivilegeGroup
sidebar_label: "CreatePrivilegeGroup()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作では、権限グループを作成します。 | C++"
type: origin
token: shared-Authentication-CreatePrivilegeGroup
displayed_sidebar: cppSidebar

---

# CreatePrivilegeGroup()

この操作では、権限グループを作成します。

```cpp
Status CreatePrivilegeGroup(const CreatePrivilegeGroupRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = CreatePrivilegeGroupRequest()
    .WithGroupName(name);
```

**リクエストメソッド：**

- `WithGroupName(const std::string& name)`

    権限グループの名前を設定します。

- `SetGroupName(const std::string& name)`

    権限グループの名前を設定します。

**戻り値：**

*[Status](./Client-Status)*

成功したかどうかを確認するには、`status.IsOk()` を確認してください。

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

status = client->CreatePrivilegeGroup(
    milvus::CreatePrivilegeGroupRequest()
        .WithGroupName(privilege_group_name)
);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
