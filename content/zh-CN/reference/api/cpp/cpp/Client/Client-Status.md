---
title: "Status | C++"
slug: /cpp/cpp/Client-Status
sidebar_label: "Status"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此类承载 SDK 调用的结果：一个 StatusCode、一条人类可读的消息，以及调用失败时的底层 RPC/server 错误码。每个 `MilvusClient` 和 `MilvusClientV2` 操作都会返回一个 `Status`；请检查 `IsOk()` 以判断操作是否成功。 | C++"
type: origin
token: shared-Client-Status
displayed_sidebar: cppSidebar

---

# Status

此类承载 SDK 调用的结果：一个 [StatusCode](#statuscode)、一条人类可读的消息，以及调用失败时的底层 RPC/server 错误码。每个 `MilvusClient` 和 `MilvusClientV2` 操作都会返回一个 `Status`；请检查 `IsOk()` 以判断操作是否成功。

```cpp
Status();

Status(StatusCode code, std::string msg);

Status(StatusCode code, std::string msg, int32_t rpc_err_code, int32_t server_err_code, int32_t legacy_server_code);
```

**参数：**

- **code** （*StatusCode*）

    客户端状态码。请参见 [StatusCode](#statuscode)。

- **msg** （*std::string*）

    错误消息。

- **rpc_err_code** （*int32_t*）

    来自 gRPC 库的错误码。

- **server_err_code** （*int32_t*）

    Milvus v2.4 及更高版本返回的服务器端错误码。

- **legacy_server_code** （*int32_t*）

    由 Milvus v2.2/v2.3. 返回的旧版服务器端错误码。

**方法：**

<NextChannel action="exclude">

- `static Status OK()`

    返回成功状态。

- `bool IsOk() const`

    如果操作成功，则返回 `true`。

- `StatusCode Code() const`

    返回状态码（通用客户端错误码）。请参见 [StatusCode](#statuscode)。

- `const std::string& Message() const`

    返回错误消息。

- `int32_t RpcErrCode() const`

    返回来自 gRPC 库的错误码，详见 [gRPC 状态码](https://grpc.github.io/grpc/cpp/md_doc_statuscodes.html)。

- `int32_t ServerCode() const`

    返回 Milvus v2.4 及更高版本的服务器端错误码。

- `int32_t LegacyServerCode() const`

    返回由 Milvus v2.2/v2.3. 提供的旧版服务器端错误码。

</NextChannel>

<NextChannel action="include">

- `static Status OK()`

    返回成功状态。

- `static Status Wrap(const Status& status, const std::string& prefix)`

    使用额外上下文包装状态，同时保留所有错误详情。消息将变为 `prefix + original message`；状态码以及 RPC/server/legacy server 错误码均原样复制。如果状态为 OK，则原样返回。

- `bool IsOk() const`

    如果操作成功，则返回 `true`。

- `StatusCode Code() const`

    返回状态码（通用客户端错误码）。请参见 [StatusCode](#statuscode)。

- `const std::string& Message() const`

    返回错误消息。

- `int32_t RpcErrCode() const`

    返回来自 gRPC 库的错误码，详见 [gRPC 状态码](https://grpc.github.io/grpc/cpp/md_doc_statuscodes.html)。

- `int32_t ServerCode() const`

    返回 Milvus v2.4 及更高版本的服务器端错误码。

- `int32_t LegacyServerCode() const`

    返回由 Milvus v2.2/v2.3. 提供的旧版服务器端错误码。

</NextChannel>

## StatusCode\{#statuscode}

此枚举表示 `Status` 中返回的 SDK 和服务器错误类别。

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

**常量：**

- **OK** (0)

    操作成功。

- **UNKNOWN_ERROR** (1)

    发生了未知错误。

- **NOT_SUPPORTED**

    不支持此操作。

- **NOT_CONNECTED**

    客户端未连接。

- **CLIENT_BUSY**

    客户端正忙，正在处理另一个请求。

- **INVALID_ARGUMENT** (1000)

    请求参数无效。

- **INVALID_AGUMENT** (1000)

    `INVALID_ARGUMENT` 的已弃用拼写别名（两者的值均为 1000）。

- **RPC_FAILED**

    RPC 在传输前或传输期间失败。

- **SERVER_FAILED**

    服务器报告了失败。

- **TIMEOUT**

    操作超时。

- **DIMENSION_NOT_EQUAL** (2000)

    向量维度不匹配。

- **VECTOR_IS_EMPTY**

    向量载荷为空。

- **JSON_PARSE_ERROR**

    无法解析 JSON 载荷。

- **DATA_UNMATCH_SCHEMA**

    数据与 Collection Schema 不匹配。

## 示例\{#example}

创建一个客户端实例，连接到本地 Milvus 服务器，并检查返回的 Status。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << "code: " << (int)status.Code() << ", message: " << status.Message() << std::endl;
}
```
