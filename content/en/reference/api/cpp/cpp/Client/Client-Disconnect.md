---
title: "Disconnect() | C++"
slug: /cpp/cpp/Client-Disconnect
sidebar_label: "Disconnect()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "This operation closes connections between the client and the server. | C++"
type: docx
token: Wom0dLES1ojjtKxa8OdckAK3n1C
sidebar_position: 6
keywords: 
  - Zilliz
  - milvus vector database
  - milvus db
  - milvus vector db
  - zilliz
  - zilliz cloud
  - cloud
  - Disconnect()
  - cppv30
displayed_sidebar: cppSidebar

---

# Disconnect()

This operation closes connections between the client and the server.

```cpp
Status Disconnect()
```

## Request Syntax\{#request-syntax}

```cpp
auto status = client->Disconnect();
```

**REQUEST METHODS:**

Not applicable; this operation has no request object.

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

client->Disconnect();
```
