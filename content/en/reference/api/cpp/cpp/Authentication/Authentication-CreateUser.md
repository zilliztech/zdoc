---
title: "CreateUser() | C++"
slug: /cpp/cpp/Authentication-CreateUser
sidebar_label: "CreateUser()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "Create an user with username and password to login milvus. | C++"
type: docx
token: InqLdJ931o15yIxpt1bcfYFinAf
sidebar_position: 5
keywords: 
  - What is unstructured data
  - Vector embeddings
  - Vector store
  - open source vector database
  - zilliz
  - zilliz cloud
  - cloud
  - CreateUser()
  - cppv30
displayed_sidebar: cppSidebar

---

# CreateUser()

Create a user with a username and password to log in to Milvus.

```cpp
Status CreateUser(const CreateUserRequest& request)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = CreateUserRequest()
    .WithUserName(name)
    .WithPassword(password)
    .WithDescription(description);
```

**REQUEST METHODS:**

- `WithUserName(const std::string& name)`

    Set name of the user.

- `SetUserName(const std::string& name)`

    Set name of the user.

- `WithPassword(const std::string& password)`

    Set password of the user.

- `SetPassword(const std::string& password)`

    Set password of the user.

- `WithDescription(const std::string& description)`

    Set description of the user.

- `SetDescription(const std::string& description)`

    Set description of the user.

**RETURNS:**

*[Status](./Client-Status)*

Returns a status indicating whether the operation succeeded.

**ERROR HANDLING:**

- **[Status](./Client-Status)**

    Failures are reported through the returned [Status](./Client-Status). The SDK converts internal exceptions into a non-OK [Status](./Client-Status); public API calls do not throw. Inspect `status.IsOk()` and `status.Message()` for failure details.

## Example\{#example}

Demonstrates CreateUser() with the C++ SDK.

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
util::CheckStatus(client->Connect(connect_param));

auto request = milvus::CreateUserRequest();
util::CheckStatus(client->CreateUser(request));
```
