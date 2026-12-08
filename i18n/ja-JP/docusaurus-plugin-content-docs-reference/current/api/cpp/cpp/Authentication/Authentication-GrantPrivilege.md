---
title: "GrantPrivilege() | C++"
slug: /cpp/cpp/Authentication-GrantPrivilege
sidebar_label: "GrantPrivilege()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、特定のオブジェクトに対してロールに権限を付与します。 | C++"
type: docx
token: FPhDdyJa4oTIAxx6dHAcn9nynld
sidebar_position: 24
keywords: 
  - NLP
  - ニューラルネットワーク
  - ディープラーニング
  - ナレッジベース
  - zilliz
  - zilliz cloud
  - クラウド
  - GrantPrivilege()
  - cppv30
displayed_sidebar: cppSidebar

---

# GrantPrivilege()

この操作は、特定のオブジェクトに対してロールに権限を付与します。

```cpp
Status GrantPrivilege(const GrantPrivilegeRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = GrantPrivilegeRequest()
    .WithRoleName(name)
    .WithObjectType(object_type)
    .WithObjectName(object_name)
    .WithPrivilege(privilege)
    .WithDatabaseName(db_name);
```

**リクエストメソッド:**

- `WithRoleName(const std::string& name)`

    ロールの名前を設定します。

- `SetRoleName(const std::string& name)`

    ロールの名前を設定します。

- `WithObjectType(const std::string& object_type)`

    `Collection` や `Global` など、対象オブジェクトの種類を設定します。

- `SetObjectType(const std::string& object_type)`

    権限を適用するオブジェクトの種類を設定します。

- `WithObjectName(const std::string& object_name)`

    対象オブジェクトの名前を設定します。`*` を使用すると、指定した種類のすべてのオブジェクトに権限が適用されます。

- `SetObjectName(const std::string& object_name)`

    権限を適用するオブジェクトの名前を設定します。

- `WithPrivilege(const std::string& privilege)`

    付与する権限の名前を設定します。利用可能な権限については、[Grant Privileges](https://milvus.io/docs/grant_privileges.md) を参照してください。

- `SetPrivilege(const std::string& privilege)`

    権限の名前を設定します。

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合は、デフォルトのデータベースが適用されます。

- `SetDatabaseName(const std::string& db_name)`

    データベース名を設定します。

**戻り値:**

*[Status](./Client-Status)*

`status.IsOk()` を確認して、成功したことを確かめます。

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を非 OK の [Status](./Client-Status) に変換します。パブリック API 呼び出しでは例外はスローされません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。[Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->GrantPrivilege(
    milvus::GrantPrivilegeRequest()
        .WithRoleName(role_name)
        .WithObjectType("Collection")
        .WithObjectName(collection_name)
        .WithPrivilege("Search")
);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
