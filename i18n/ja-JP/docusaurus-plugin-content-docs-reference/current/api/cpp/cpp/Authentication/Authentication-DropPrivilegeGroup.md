---
title: "DropPrivilegeGroup() | C++"
slug: /cpp/cpp/Authentication-DropPrivilegeGroup
sidebar_label: "DropPrivilegeGroup()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "特権グループを削除します。 | C++"
type: origin
token: shared-Authentication-DropPrivilegeGroup
displayed_sidebar: cppSidebar

---

# DropPrivilegeGroup()

特権グループを削除します。

```cpp
Status DropPrivilegeGroup(const DropPrivilegeGroupRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = DropPrivilegeGroupRequest()
    .WithGroupName(name);
```

**リクエストメソッド：**

- `WithGroupName(const std::string& name)`

    特権グループの名前を設定します。

- `SetGroupName(const std::string& name)`

    特権グループの名前を設定します。

**戻り値：**

*[Status](./Client-Status)*

成功したことを確認するには、`status.IsOk()` を確認します。

**エラー処理：**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を非 OK の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細を確認するには、`status.IsOk()` と `status.Message()` を確認します。[Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->DropPrivilegeGroup(
    milvus::DropPrivilegeGroupRequest()
        .WithGroupName(privilege_group_name)
);

if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
