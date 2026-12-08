---
title: "UseDatabase() | C++"
slug: /cpp/cpp/Client-UseDatabase
sidebar_label: "UseDatabase()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、同じ Milvus サーバー上の別のデータベースへクライアントの接続を切り替えます。 | C++"
type: docx
token: G70Odip3yoLDIwxaUGEc2e2Snoh
sidebar_position: 13
keywords: 
  - ニューラルネットワーク
  - ディープラーニング
  - ナレッジベース
  - 自然言語処理
  - zilliz
  - zilliz cloud
  - クラウド
  - UseDatabase()
  - cppv30
displayed_sidebar: cppSidebar

---

# UseDatabase()

この操作は、同じ Milvus サーバー上の別のデータベースへクライアントの接続を切り替えます。

```cpp
Status UseDatabase(const std::string& db_name)
```

## リクエスト構文\{#request-syntax}

```cpp
auto status = client->UseDatabase(db_name);
```

**リクエストメソッド：**

該当しません。この操作は `db_name` を直接受け付け、リクエストビルダーメソッドはありません。

**戻り値：**

*[Status](./Client-Status)*

操作が成功したかどうかを示すステータスを返します。

**エラーハンドリング：**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しでは、例外はスローされません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。

## 例\{#example}

接続済みの MilvusClientV2 で UseDatabase() を呼び出し、接続先を別のデータベースに切り替えます。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->UseDatabase("my_database");
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
