---
title: "UseDatabase() | C++"
slug: /cpp/cpp/Client-UseDatabase
sidebar_label: "UseDatabase()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation switches the client's connection to another database on the same Milvus server. | C++"
type: docx
token: G70Odip3yoLDIwxaUGEc2e2Snoh
sidebar_position: 13
keywords: 
  - Neural Network
  - Deep Learning
  - Knowledge base
  - natural language processing
  - zilliz
  - zilliz cloud
  - cloud
  - UseDatabase()
  - cppv30
displayed_sidebar: cppSidebar

---

# UseDatabase()

This operation switches the client's connection to another database on the same Milvus server.

```cpp
Status UseDatabase(const std::string& db_name)
```

## Request Syntax\{#request-syntax}

```cpp
auto status = client->UseDatabase(db_name);
```

**REQUEST METHODS:**

Not applicable; this operation accepts `db_name` directly and has no request builder methods.

**RETURNS:**

*[Status](./Client-Status)*

Returns a status indicating whether the operation succeeded.

**ERROR HANDLING:**

- **[Status](./Client-Status)**

    Failures are reported through the returned [Status](./Client-Status). The SDK converts internal exceptions into a non-OK [Status](./Client-Status); public API calls do not throw. Inspect `status.IsOk()` and `status.Message()` for failure details.

## Example\{#example}

Call UseDatabase() on a connected MilvusClientV2 to switch the connection to another database.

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
