---
title: "CreateRole() | C++"
slug: /cpp/cpp/Authentication-CreateRole
sidebar_label: "CreateRole()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "特定の権限を持つロールを作成します。 | C++"
type: origin
token: shared-Authentication-CreateRole
displayed_sidebar: cppSidebar

---

# CreateRole()

特定の権限を持つロールを作成します。

```cpp
Status CreateRole(const CreateRoleRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = CreateRoleRequest()
    .WithRoleName(name)
    .WithDescription(description);
```

**リクエストメソッド：**

- `WithRoleName(const std::string& name)`

    ロールの名前を設定します。

- `SetRoleName(const std::string& name)`

    ロールの名前を設定します。

- `WithDescription(const std::string& description)`

    ロールの説明を設定します。

- `SetDescription(const std::string& description)`

    ロールの説明を設定します。

**戻り値：**

*[Status](./Client-Status)*

操作が成功したかどうかを示すステータスを返します。

**エラーハンドリング：**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。

## 例\{#example}

C++ SDK で CreateRole() の使用例を示します。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
util::CheckStatus(client->Connect(connect_param));

auto request = milvus::CreateRoleRequest();
util::CheckStatus(client->CreateRole(request));
```
