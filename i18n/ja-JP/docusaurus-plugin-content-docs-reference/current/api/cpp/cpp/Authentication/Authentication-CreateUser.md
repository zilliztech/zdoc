---
title: "CreateUser() | C++"
slug: /cpp/cpp/Authentication-CreateUser
sidebar_label: "CreateUser()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "ユーザー名とパスワードを使用して Milvus にログインするユーザーを作成します。 | C++"
type: docx
token: InqLdJ931o15yIxpt1bcfYFinAf
sidebar_position: 5
keywords: 
  - What is unstructured data
  - ベクトル埋め込み
  - ベクトルストア
  - オープンソースのベクトルデータベース
  - zilliz
  - zilliz cloud
  - cloud
  - CreateUser()
  - cppv30
displayed_sidebar: cppSidebar

---

# CreateUser()

ユーザー名とパスワードを使用して Milvus にログインするユーザーを作成します。

```cpp
Status CreateUser(const CreateUserRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = CreateUserRequest()
    .WithUserName(name)
    .WithPassword(password)
    .WithDescription(description);
```

**リクエスト メソッド:**

- `WithUserName(const std::string& name)`

    ユーザー名を設定します。

- `SetUserName(const std::string& name)`

    ユーザー名を設定します。

- `WithPassword(const std::string& password)`

    ユーザーのパスワードを設定します。

- `SetPassword(const std::string& password)`

    ユーザーのパスワードを設定します。

- `WithDescription(const std::string& description)`

    ユーザーの説明を設定します。

- `SetDescription(const std::string& description)`

    ユーザーの説明を設定します。

**戻り値:**

*[Status](./Client-Status)*

操作が成功したかどうかを示すステータスを返します。

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細については、`status.IsOk()` および `status.Message()` を確認してください。

## 例\{#example}

C++ SDK で CreateUser() を使用する例を示します。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
util::CheckStatus(client->Connect(connect_param));

auto request = milvus::CreateUserRequest();
util::CheckStatus(client->CreateUser(request));
```
