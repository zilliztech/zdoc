---
title: "GetServerVersionV2() | C++"
slug: /cpp/cpp/Client-GetServerVersionV2
sidebar_label: "GetServerVersionV2()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、Milvus サーバーのバージョンを返します。リクエストで `WithDetail(true)` を設定すると、レスポンスにはサーバーのビルド時間、Git コミット、Go バージョン、デプロイモードも含まれます。 | C++"
type: docx
token: EVSGdMtnqoaLzixGFkfcrdCHnNe
sidebar_position: 9
keywords: 
  - オープンソースのベクトルデータベース
  - オープンソースのベクトル DB
  - ベクトルデータベースの例
  - RAG ベクトルデータベース
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - GetServerVersionV2()
  - cppv30
displayed_sidebar: cppSidebar

---

# GetServerVersionV2()

この操作は、Milvus サーバーのバージョンを返します。リクエストで `WithDetail(true)` を設定すると、レスポンスにはサーバーのビルド時間、Git コミット、Go バージョン、デプロイモードも含まれます。

```cpp
Status GetServerVersionV2(const GetServerVersionRequest& request, GetServerVersionResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = GetServerVersionRequest()
    .WithDetail(detail);
```

**リクエストメソッド:**

- `WithDetail(bool detail)`

    `true` に設定すると、レスポンスにはサーバーのビルド時間、Git コミット、Go バージョン、およびデプロイモードも含まれます。

- `SetDetail(bool detail)`

    `true` に設定すると、レスポンスにはサーバーのビルド時間、Git コミット、Go バージョン、およびデプロイモードも含まれます。

**戻り値:**

*[Status](./Client-Status)* と *GetServerVersionResponse*

成功したかどうかは `status.IsOk()` で確認します。

### GetServerVersionResponse\{#getserverversionresponse}

**メソッド:**

- `const std::string& Version() const`

    サーバーのバージョンを返します。

- `const std::string& BuildTime() const`

    サーバーのビルド時間を返します。リクエストで `WithDetail(true)` を設定すると、この値が格納されます。

- `const std::string& GitCommit() const`

    サーバーの Git コミットを返します。リクエストで `WithDetail(true)` を設定すると、この値が格納されます。

- `const std::string& GoVersion() const`

    サーバーのビルドに使用された Go バージョンを返します。リクエストで `WithDetail(true)` を設定すると、この値が格納されます。

- `const std::string& DeployMode() const`

    サーバーのデプロイモードを返します。リクエストで `WithDetail(true)` を設定すると、この値が格納されます。

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を介して報告されます。SDK は内部例外を非 OK の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細を確認するには、`status.IsOk()` と `status.Message()` を調べてください。[Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::GetServerVersionRequest request;
request.WithDetail(true);
milvus::GetServerVersionResponse response;
status = client->GetServerVersionV2(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
std::cout << "The milvus server version is: " << response.Version() << std::endl;
```
