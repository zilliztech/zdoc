---
title: "RevokePrivilegeV2() | C++"
slug: /cpp/cpp/Authentication-RevokePrivilegeV2
sidebar_label: "RevokePrivilegeV2()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、ロールから権限または権限グループを取り消します。 | C++"
type: docx
token: RC3FdSxLbov3uixeCBlcWud8nCd
sidebar_position: 18
keywords: 
  - Faiss
  - Video search
  - AI Hallucination
  - AI Agent
  - zilliz
  - zilliz cloud
  - cloud
  - RevokePrivilegeV2()
  - cppv30
displayed_sidebar: cppSidebar

---

# RevokePrivilegeV2()

この操作は、ロールから権限または権限グループを取り消します。

```cpp
Status RevokePrivilegeV2(const RevokePrivilegeV2Request& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = RevokePrivilegeV2Request()
    .WithRoleName(name)
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithPrivilege(privilege);
```

**リクエストメソッド:**

- `WithRoleName(const std::string& name)`

    ロール名を設定します。

- `SetRoleName(const std::string& name)`

    ロール名を設定します。

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。

- `SetDatabaseName(const std::string& db_name)`

    データベース名を設定します。

- `WithCollectionName(const std::string& collection_name)`

    対象のコレクション名を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `WithPrivilege(const std::string& privilege)`

    権限名を設定します。利用可能な権限については、[このページ](https://milvus.io/docs/grant_privileges.md)を参照してください。

- `SetPrivilege(const std::string& privilege)`

    権限名を設定します。

**戻り値:**

*[Status](./Client-Status)*

`status.IsOk()` を確認し、成功したかどうかを判断します。

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を非 OK の [Status](./Client-Status) に変換します。パブリック API 呼び出しでは例外はスローされません。失敗の詳細については、`status.IsOk()` および `status.Message()` を確認してください。[Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->RevokePrivilegeV2(milvus::RevokePrivilegeV2Request()
                                       .WithRoleName(role_name)
                                       .WithPrivilege(privilege_group_name)
                                       .WithCollectionName(collection_name));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
