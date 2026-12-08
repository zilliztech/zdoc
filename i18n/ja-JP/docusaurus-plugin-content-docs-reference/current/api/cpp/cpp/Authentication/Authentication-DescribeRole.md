---
title: "DescribeRole() | C++"
slug: /cpp/cpp/Authentication-DescribeRole
sidebar_label: "DescribeRole()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、指定したロールの詳細情報を提供します。 | C++"
type: docx
token: U8KCdu2BRohC5CxZK7vch6TGnrc
sidebar_position: 6
keywords: 
  - AI ハルシネーション
  - AI エージェント
  - セマンティック検索
  - 異常検知
  - zilliz
  - zilliz cloud
  - cloud
  - DescribeRole()
  - cppv30
displayed_sidebar: cppSidebar

---

# DescribeRole()

この操作は、指定したロールの詳細情報を提供します。

```cpp
Status DescribeRole(const DescribeRoleRequest& request, DescribeRoleResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = DescribeRoleRequest()
    .WithRoleName(name)
    .WithDatabaseName(db_name);
```

**リクエストメソッド:**

- `WithRoleName(const std::string& name)`

    詳細を取得するロールの名前を設定します。

- `SetRoleName(const std::string& name)`

    ロールの名前を設定します。

- `WithDatabaseName(const std::string& db_name)`

    ロールのスコープとなるデータベース名を設定します。任意です。

- `SetDatabaseName(const std::string& db_name)`

    ロールが割り当てられるデータベース名を設定します。

**戻り値:**

*[Status](./Client-Status)*

操作が成功したかどうかを示すステータスを返します。

- **response** (*DescribeRoleResponse*)

    - **Desc** (*const RoleDesc&*)

        ロールの説明を取得します。以下のメンバーは `RoleDesc` に属します。

        - **Name** (*const std::string&*)

            ロールの名前です。

        - **Description** (*const std::string&*)

            ロールの説明を取得します。

        - **GrantItems** (*const std::ベクトル&lt;GrantItem&gt;&*)

            このロールに付与された権限のリストです。各エントリは、以下のフィールドを持つ `GrantItem` のプレーンな構造体です。

            - **object_type_** (*std::string*)

                権限の種類です。たとえば `Global` または `Collection` です。

            - **object_name_** (*std::string*)

                権限の対象オブジェクト名です。たとえば、コレクション名または `*` です。

            - **db_name_** (*std::string*)

                権限が有効になるデータベースです。

            - **role_name_** (*std::string*)

                権限の付与先となるロールです。

            - **privilege_** (*std::string*)

                権限名です。たとえば `Insert` または `Search` です。

            - **grantor_name_** (*std::string*)

                権限を付与したユーザーの名前です。

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。公開 API の呼び出しでは例外はスローされません。失敗の詳細については、`status.IsOk()` および `status.Message()` を確認してください。詳細は、[Status](./Client-Status) を参照してください。

## 例\{#example}

MilvusClientV2 に接続した後、&lt;role_name&gt; という名前のロールの詳細を取得します。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::DescribeRoleRequest()
    .WithRoleName(name)
    .WithDatabaseName(db_name);
milvus::DescribeRoleResponse response;
status = client->DescribeRole(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
