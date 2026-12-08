---
title: "RemovePrivilegesFromGroup() | C++"
slug: /cpp/cpp/Authentication-RemovePrivilegesFromGroup
sidebar_label: "RemovePrivilegesFromGroup()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、特権グループから特権を削除します。 | C++"
type: docx
token: TCfed4TH2o0XkdxkZDPcwPTdnWG
sidebar_position: 17
keywords: 
  - Deep Learning
  - Knowledge base
  - natural language processing
  - AI chatbots
  - zilliz
  - zilliz cloud
  - cloud
  - RemovePrivilegesFromGroup()
  - cppv30
displayed_sidebar: cppSidebar

---

# RemovePrivilegesFromGroup()

この操作は、特権グループから特権を削除します。

```cpp
Status RemovePrivilegesFromGroup(const RemovePrivilegesFromGroupRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = RemovePrivilegesFromGroupRequest()
    .WithGroupName(name)
    .WithPrivileges(privileges);
```

**リクエストメソッド:**

- `WithGroupName(const std::string& name)`

    この操作の対象となる特権グループの名前を設定します。

- `SetGroupName(const std::string& name)`

    この操作の対象となる特権グループの名前を設定します。

- `WithPrivileges(std::set<std::string>&& privileges)`

    指定したグループから削除する特権を設定します。

- `SetPrivileges(std::set<std::string>&& privileges)`

    指定したグループから削除する特権を設定します。

- `AddPrivilege(const std::string& privilege)`

    指定したグループから削除する特権を1つ追加します。

**戻り値:**

*[Status](./Client-Status)*

`status.IsOk()` を確認して、成功したかどうかを判断します。

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を介して報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。[Status](./Client-Status) を参照してください。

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
status = client->RemovePrivilegesFromGroup(
    milvus::RemovePrivilegesFromGroupRequest()
       .WithGroupName(privilege_group_name)
       .WithPrivileges(std::move(privileges))
);

if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
