---
title: "CreateRole() | C++"
slug: /cpp/cpp/Authentication-CreateRole
sidebar_label: "CreateRole()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Create a role with specific privileges. | C++"
type: origin
token: shared-Authentication-CreateRole
displayed_sidebar: cppSidebar

---

# CreateRole()

Create a role with specific privileges.

```cpp
Status CreateRole(const CreateRoleRequest& request)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = CreateRoleRequest()
    .WithRoleName(name)
    .WithDescription(description);
```

**REQUEST METHODS:**

- `WithRoleName(const std::string& name)`

    Set name of the role.

- `SetRoleName(const std::string& name)`

    Set name of the role.

- `WithDescription(const std::string& description)`

    Set description of the role.

- `SetDescription(const std::string& description)`

    Set description of the role.

**RETURNS:**

*[Status](./Client-Status)*

Returns a status indicating whether the operation succeeded.

**ERROR HANDLING:**

- **[Status](./Client-Status)**

    Failures are reported through the returned [Status](./Client-Status). The SDK converts internal exceptions into a non-OK [Status](./Client-Status); public API calls do not throw. Inspect `status.IsOk()` and `status.Message()` for failure details.

## Example\{#example}

Demonstrates CreateRole() with the C++ SDK.

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
util::CheckStatus(client->Connect(connect_param));

auto request = milvus::CreateRoleRequest();
util::CheckStatus(client->CreateRole(request));
```
