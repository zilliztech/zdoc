---
title: "AddCollectionFunction() | C++"
slug: /cpp/cpp/Collections-AddCollectionFunction
sidebar_label: "AddCollectionFunction()"
beta: false
added_since: v2.6.3
last_modified: v3.0.x
deprecate_since: v3.0.x
notebook: false
description: "この操作は、既存のコレクションに関数を追加します。 | C++"
type: docx
token: OrRqdvj4yoN2cMxbHUkcEE9Xnbg
sidebar_position: 2
keywords: 
  - ベクトルデータベースとは
  - ベクトルDB
  - マルチモーダルベクトルデータベース検索
  - 検索拡張生成
  - zilliz
  - zilliz cloud
  - cloud
  - AddCollectionFunction()
  - cppv30
displayed_sidebar: cppSidebar

---

import Admonition from '@theme/Admonition';

# AddCollectionFunction()

この操作は、既存のコレクションに関数を追加します。

<Admonition type="info" icon="📘" title="Notes">

v3.0.x では非推奨です。関数を新しい出力フィールドおよびバインドされたインデックスとともに追加するには、[AddFunctionField()](./Collections-AddFunctionField) を使用してください。

</Admonition>

```cpp
Status AddCollectionFunction(const AddCollectionFunctionRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = AddCollectionFunctionRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithFunction(function);
```

**リクエストメソッド:**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合はデフォルトのデータベースが使用されます。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合はデフォルトのデータベースが使用されます。

- `WithCollectionName(const std::string& collection_name)`

    関数を追加するコレクションの名前を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `WithFunction(const FunctionPtr& function)`

    コレクションに追加する関数を、関数定義への共有ポインタとして設定します。

- `SetFunction(const FunctionPtr& function)`

    追加する関数を設定します。

**戻り値:**

*[Status](./Client-Status)*

関数が正常に追加されたかどうかを示す [Status](./Client-Status) を返します。

**エラーハンドリング:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を非 OK の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。

## 例\{#example}

接続済みの MilvusClientV2 で AddCollectionFunction() を呼び出し、既存のコレクションに関数を追加します。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::AddCollectionFunctionRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithFunction(function);
status = client->AddCollectionFunction(request);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
