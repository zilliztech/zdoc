---
title: "SetRetryParam() | C++"
slug: /cpp/cpp/Client-SetRetryParam
sidebar_label: "SetRetryParam()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作会重置每次 RPC 调用的重试规则。 | C++"
type: docx
token: IR7hd6VQcoQPg3xNzL2cBw6Nn7f
sidebar_position: 11
keywords: 
  - 多模态向量 Database 检索
  - 检索增强生成
  - 大语言模型
  - 向量化
  - zilliz
  - zilliz cloud
  - cloud
  - SetRetryParam()
  - cppv30
displayed_sidebar: cppSidebar

---

# SetRetryParam()

此操作用于重置每次 RPC 调用的重试规则。

```cpp
Status SetRetryParam(const RetryParam& retry_param)
```

**参数：**

- **retry_param** (*const RetryParam&*)

    设置重试参数。

### RetryParam\{#retryparam}

此类保存传递给 `SetRetryParam()` 的重试参数。对于可重试的服务器错误（例如速率限制响应），SDK 将根据这些参数自动重新发起 RPC 调用。网络错误和不可恢复的错误不会重试。

```cpp
RetryParam param;
```

**方法：**

- `WithMaxRetryTimes(uint64_t max_retry_times)`

    设置最大重试次数。默认值：`75`。

- `SetMaxRetryTimes(uint64_t max_retry_times)`

    设置最大重试次数。

- `WithMaxRetryTimeoutMs(uint64_t max_retry_timeout_ms)`

    设置所有重试尝试的总超时时间（以毫秒为单位）。一旦超过此限制，无论 `WithMaxRetryTimes()` 的值如何，都不会再进行重试。值为 `0` 表示不强制执行超时。默认值：`0`。

- `SetMaxRetryTimeoutMs(uint64_t max_retry_timeout_ms)`

    设置所有重试尝试的总超时时间（以毫秒为单位）。

- `WithInitialBackOffMs(uint64_t initial_backoff_ms)`

    设置首次重试前的初始等待间隔（以毫秒为单位）。必须大于 `0`。默认值：`10`。

- `SetInitialBackOffMs(uint64_t initial_backoff_ms)`

    设置首次重试前的初始等待间隔（以毫秒为单位）。

- `WithMaxBackOffMs(uint64_t max_backoff_ms)`

    设置重试之间的最大等待间隔（以毫秒为单位）。每次尝试时，退避时间都会按 `WithBackOffMultiplier()` 增长，但以此值为上限。必须大于 `0`。默认值：`3000`。

- `SetMaxBackOffMs(uint64_t max_backoff_ms)`

    设置重试之间的最大等待间隔（以毫秒为单位）。

- `WithBackOffMultiplier(uint64_t backoff_multiplier)`

    设置每次重试后应用于当前退避间隔的乘数。例如，乘数为 `3` 时，每次后续尝试的等待时间都会变为原来的三倍。必须大于 `0`。默认值：`3`。

- `SetBackOffMultiplier(uint64_t backoff_multiplier)`

    设置每次重试后应用于当前退避间隔的乘数。

- `WithRetryOnRateLimit(bool retry_on_ratelimit)`

    当为 `true` 时，服务器返回的速率限制错误会触发重试。默认值：`true`。

- `SetRetryOnRateLimit(bool retry_on_ratelimit)`

    当为 `true` 时，服务器返回的速率限制错误会触发重试。

## 请求语法\{#request-syntax}

```cpp
auto status = client->SetRetryParam(retry_param);
```

**请求方法：**

不适用；此操作直接接受 `RetryParam`，没有请求构建器方法。

**返回值：**

*[Status](./Client-Status)*

请检查 `status.IsOk()` 以确认操作是否成功。

**错误处理：**

- **[Status](./Client-Status)**

    失败情况通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。请参见 [Status](./Client-Status)。

## 示例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::RetryParam retry_param;
retry_param.WithMaxRetryTimes(10)
           .WithInitialBackOffMs(100)
           .WithMaxBackOffMs(5000)
           .WithBackOffMultiplier(2)
           .WithRetryOnRateLimit(true);

status = client->SetRetryParam(retry_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
