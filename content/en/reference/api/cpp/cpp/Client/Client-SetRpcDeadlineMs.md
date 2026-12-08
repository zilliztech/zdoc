---
title: "SetRpcDeadlineMs() | C++"
slug: /cpp/cpp/Client-SetRpcDeadlineMs
sidebar_label: "SetRpcDeadlineMs()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "This operation changes the timeout value in milliseconds for each RPC call. | C++"
type: docx
token: Ff8gdJFLKoKfACxQXBxcK6mmnNf
sidebar_position: 12
keywords: 
  - AI Agent
  - semantic search
  - Anomaly Detection
  - sentence transformers
  - zilliz
  - zilliz cloud
  - cloud
  - SetRpcDeadlineMs()
  - cppv30
displayed_sidebar: cppSidebar

---

# SetRpcDeadlineMs()

This operation changes the timeout value in milliseconds for each RPC call.

```cpp
Status SetRpcDeadlineMs(uint64_t timeout_ms)
```

**PARAMETERS:**

- **timeout_ms** (*uint64_t*)

    Sets the timeout duration in milliseconds.

## Request Syntax\{#request-syntax}

```cpp
auto status = client->SetRpcDeadlineMs(timeout_ms);
```

**REQUEST METHODS:**

Not applicable; this operation accepts `timeout_ms` directly and has no request builder methods.

**RETURNS:**

*[Status](./Client-Status)*

Check `status.IsOk()` to confirm success.

**ERROR HANDLING:**

- **[Status](./Client-Status)**

    Failures are reported through the returned [Status](./Client-Status). The SDK converts internal exceptions into a non-OK [Status](./Client-Status); public API calls do not throw. Inspect `status.IsOk()` and `status.Message()` for failure details. See [Status](./Client-Status).

## Example\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

// set timeout value for each rpc call
client->SetRpcDeadlineMs(1000);
```
