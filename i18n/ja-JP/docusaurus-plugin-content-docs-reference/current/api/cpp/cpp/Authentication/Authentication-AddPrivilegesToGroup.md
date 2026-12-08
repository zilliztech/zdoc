---
title: "AddPrivilegesToGroup() | C++"
slug: /cpp/cpp/Authentication-AddPrivilegesToGroup
sidebar_label: "AddPrivilegesToGroup()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作では、権限グループに権限を追加します。 | C++"
type: origin
token: shared-Authentication-AddPrivilegesToGroup
displayed_sidebar: cppSidebar

---

# AddPrivilegesToGroup()

この操作では、権限グループに権限を追加します。

```cpp
Status AddPrivilegesToGroup(const AddPrivilegesToGroupRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = AddPrivilegesToGroupRequest()
    .WithGroupName(name)
    .WithPrivileges(privileges);
```

**リクエストメソッド：**

- `WithGroupName(const std::string& name)`

    この操作の対象となる権限グループの名前を設定します。

- `SetGroupName(const std::string& name)`

    この操作の対象となる権限グループの名前を設定します。

- `WithPrivileges(std::set<std::string>&& privileges)`

    指定したグループに追加する権限を設定します。

- `SetPrivileges(std::set<std::string>&& privileges)`

    指定したグループに追加する権限を設定します。

- `AddPrivilege(const std::string& privilege)`

    指定したグループに付与する権限を1つ追加します。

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

std::set<std::string> privileges = {"Search", "Query"};
status = client->AddPrivilegesToGroup(
    milvus::AddPrivilegesToGroupRequest()
        .WithGroupName(privilege_group_name)
        .WithPrivileges(std::move(privileges))
);

if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
