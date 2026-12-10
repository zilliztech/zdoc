---
title: "ステータス | C++"
slug: /cpp/cpp/Client-Status
sidebar_label: "ステータス"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このクラスは、SDK 呼び出しの結果として、StatusCode、人間が読めるメッセージ、および呼び出し失敗時の基になる RPC/server のエラーコードを保持します。すべての `MilvusClient` および `MilvusClientV2` の操作は `Status` を返します。操作が成功したかどうかを判断するには、`IsOk()` を確認してください。 | C++"
type: origin
token: shared-Client-Status
displayed_sidebar: cppSidebar

---

# ステータス

このクラスは、SDK 呼び出しの結果として、[StatusCode](#statuscode)、人間が読めるメッセージ、および呼び出し失敗時の基になる RPC/server のエラーコードを保持します。すべての `MilvusClient` および `MilvusClientV2` の操作は `Status` を返します。操作が成功したかどうかを判断するには、`IsOk()` を確認してください。

```cpp
Status();

Status(StatusCode code, std::string msg);

Status(StatusCode code, std::string msg, int32_t rpc_err_code, int32_t server_err_code, int32_t legacy_server_code);
```

**パラメーター:**

- **code** (*StatusCode*)

    クライアント側のステータスコードです。[StatusCode](#statuscode) を参照してください。

- **msg** (*std::string*)

    エラーメッセージです。

- **rpc_err_code** (*int32_t*)

    gRPC ライブラリからのエラーコードです。

- **server_err_code** (*int32_t*)

    Milvus v2.4 以降で返されるサーバー側のエラーコードです。

- **legacy_server_code** (*int32_t*)

    Milvus v2.2/v2.3. で返されるレガシーなサーバー側のエラーコードです。

**メソッド:**

<NextChannel action="exclude">

- `static Status OK()`

    成功ステータスを返します。

- `bool IsOk() const`

    操作が成功した場合は `true` を返します。

- `StatusCode Code() const`

    ステータスコード（クライアント側の一般的なエラーコード）を返します。[StatusCode](#statuscode) を参照してください。

- `const std::string& Message() const`

    エラーメッセージを返します。

- `int32_t RpcErrCode() const`

    gRPC ライブラリからのエラーコードを返します。コードは [gRPC ステータスコード](https://grpc.github.io/grpc/cpp/md_doc_statuscodes.html) に記載されています。

- `int32_t ServerCode() const`

    Milvus v2.4 以降のサーバー側のエラーコードを返します。

- `int32_t LegacyServerCode() const`

    Milvus v2.2/v2.3. のレガシーなサーバー側のエラーコードを返します。

</NextChannel>

<NextChannel action="include">

- `static Status OK()`

    成功ステータスを返します。

- `static Status Wrap(const Status& status, const std::string& prefix)`

    追加のコンテキストを付けてステータスをラップし、エラーの詳細をすべて保持します。メッセージは `prefix + original message` になります。コードおよび RPC/server/legacy サーバーのエラーコードは変更されずにコピーされます。OK ステータスは変更されずに返されます。

- `bool IsOk() const`

    操作が成功した場合は `true` を返します。

- `StatusCode Code() const`

    ステータスコード（クライアント側の一般的なエラーコード）を返します。[StatusCode](#statuscode) を参照してください。

- `const std::string& Message() const`

    エラーメッセージを返します。

- `int32_t RpcErrCode() const`

    gRPC ライブラリからのエラーコードを返します。コードは [gRPC ステータスコード](https://grpc.github.io/grpc/cpp/md_doc_statuscodes.html) に記載されています。

- `int32_t ServerCode() const`

    Milvus v2.4 以降のサーバー側のエラーコードを返します。

- `int32_t LegacyServerCode() const`

    Milvus v2.2/v2.3. のレガシーなサーバー側のエラーコードを返します。

</NextChannel>

## StatusCode\{#statuscode}

この列挙型は、`Status` で返される SDK およびサーバーのエラーカテゴリを識別します。

```cpp
enum class StatusCode {
    OK = 0,
    UNKNOWN_ERROR = 1,
    NOT_SUPPORTED,
    NOT_CONNECTED,
    CLIENT_BUSY,
    INVALID_ARGUMENT = 1000,
    INVALID_AGUMENT = 1000,
    RPC_FAILED,
    SERVER_FAILED,
    TIMEOUT,
    DIMENSION_NOT_EQUAL = 2000,
    VECTOR_IS_EMPTY,
    JSON_PARSE_ERROR,
    DATA_UNMATCH_SCHEMA,
};
```

**定数:**

- **OK** (0)

    操作が成功しました。

- **UNKNOWN_ERROR** (1)

    不明なエラーが発生しました。

- **NOT_SUPPORTED**

    この操作はサポートされていません。

- **NOT_CONNECTED**

    クライアントが接続されていません。

- **CLIENT_BUSY**

    クライアントは別のリクエストを処理中のため、ビジー状態です。

- **INVALID_ARGUMENT** (1000)

    リクエストの引数が無効です。

- **INVALID_AGUMENT** (1000)

    `INVALID_ARGUMENT` の非推奨の綴りエイリアスです（どちらも値は 1000 です）。

- **RPC_FAILED**

    転送の前または転送中に RPC が失敗しました。

- **SERVER_FAILED**

    サーバーから失敗が報告されました。

- **TIMEOUT**

    操作がタイムアウトしました。

- **DIMENSION_NOT_EQUAL** (2000)

    ベクトルの次元が一致しません。

- **VECTOR_IS_EMPTY**

    ベクトルペイロードが空です。

- **JSON_PARSE_ERROR**

    JSON ペイロードを解析できませんでした。

- **DATA_UNMATCH_SCHEMA**

    データがコレクションのスキーマと一致しません。

## 例\{#example}

クライアントインスタンスを作成し、ローカルの Milvus サーバーに接続して、返された Status を確認します。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << "code: " << (int)status.Code() << ", message: " << status.Message() << std::endl;
}
```
