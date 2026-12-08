---
title: "GrantPrivilegeV2() | C++"
slug: /cpp/cpp/Authentication-GrantPrivilegeV2
sidebar_label: "GrantPrivilegeV2()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、ロールに権限または権限グループを付与します。 | C++"
type: docx
token: RkNpdn17xopIkwxeBxYcmQj0nFg
sidebar_position: 11
keywords: 
  - Similarity Search
  - multimodal RAG
  - llm hallucinations
  - hybrid search
  - zilliz
  - zilliz cloud
  - cloud
  - GrantPrivilegeV2()
  - cppv30
displayed_sidebar: cppSidebar

---

# GrantPrivilegeV2()

この操作は、ロールに権限または権限グループを付与します。

```cpp
Status GrantPrivilegeV2(const GrantPrivilegeV2Request& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = GrantPrivilegeV2Request()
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

    ロールの対象となるデータベース名を設定します。

- `SetDatabaseName(const std::string& db_name)`

    データベース名を設定します。

- `WithCollectionName(const std::string& collection_name)`

    ロールの対象となるコレクション名を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `WithPrivilege(const std::string& privilege)`

    ロールに割り当てる権限名を設定します。利用可能な権限については、[このページ](https://milvus.io/docs/grant_privileges.md)を参照してください。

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

status = client->GrantPrivilegeV2(
    milvus::GrantPrivilegeV2Request()
        .WithRoleName(role_name)
        .WithPrivilege(privilege_group_name)
        .WithCollectionName(collection_name)
);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
