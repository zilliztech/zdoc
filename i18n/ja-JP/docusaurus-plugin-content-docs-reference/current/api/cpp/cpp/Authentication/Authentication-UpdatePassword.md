---
title: "UpdatePassword() | C++"
slug: /cpp/cpp/Authentication-UpdatePassword
sidebar_label: "UpdatePassword()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作はユーザーのパスワードを更新します。 | C++"
type: docx
token: Livud2dUIotCQbxD8SFc8oWwnGp
sidebar_position: 21
keywords: 
  - Milvus ベクトルデータベース
  - Milvus DB
  - Milvus ベクトル DB
  - Zilliz Cloud
  - zilliz
  - zilliz cloud
  - cloud
  - UpdatePassword()
  - cppv30
displayed_sidebar: cppSidebar

---

# UpdatePassword()

この操作はユーザーのパスワードを更新します。

```cpp
Status UpdatePassword(const UpdatePasswordRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = UpdatePasswordRequest()
    .WithUserName(name)
    .WithOldPassword(password1)
    .WithNewPassword(password2)
    .WithDescription(description)
    .WithResetConnection(reset_connection);
```

**リクエストメソッド：**

- `WithUserName(const std::string& name)`

    ユーザーの名前を設定します。

- `SetUserName(const std::string& name)`

    ユーザーの名前を設定します。

- `WithOldPassword(const std::string& password)`

    ユーザーのパスワードを設定します。

- `SetOldPassword(const std::string& password)`

    ユーザーのパスワードを設定します。

- `WithNewPassword(const std::string& password)`

    ユーザーの新しいパスワードを設定します。

- `SetNewPassword(const std::string& password)`

    ユーザーの新しいパスワードを設定します。

- `WithDescription(const std::string& description)`

    ユーザーの説明を設定します。

- `SetDescription(const std::string& description)`

    ユーザーの説明を設定します。

- `WithResetConnection(bool reset_connection)`

    パスワードの更新後にクライアント接続をリセットするかどうかを指定します。パスワードは、再接続を試行する前にサーバー上で更新されます。再接続に失敗した場合、返された [Status](./Client-Status) には、パスワードは更新されたものの、新しい認証情報を使用して接続を手動で再確立する必要があることが示されます。

- `SetResetConnection(bool reset_connection)`

    パスワードの更新後に、新しい認証情報を使用して現在の接続をリセットするかどうかを設定します。true の場合、クライアントは新しいパスワードを使用して再接続するため、後続の RPC が引き続き動作します。注記：パスワードは、再接続を試行する前にサーバー上で更新されます。再接続に失敗した場合、返された [Status](./Client-Status) には、パスワードは更新されたものの、新しい認証情報を使用して接続を手動で再確立する必要があることが示されます。

**戻り値：**

*[Status](./Client-Status)*

成功したことを確認するには、`status.IsOk()` を確認してください。

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細については、`status.IsOk()` および `status.Message()` を確認してください。詳細は、[Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->UpdatePassword(
    milvus::UpdatePasswordRequest()
        .WithUserName(user_name)
        .WithOldPassword("P@ssw0rd!")
        .WithNewPassword("P@ssw1rd#")
);

if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
