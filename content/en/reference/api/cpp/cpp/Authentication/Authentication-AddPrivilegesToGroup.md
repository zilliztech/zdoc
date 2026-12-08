---
title: "AddPrivilegesToGroup() | C++"
slug: /cpp/cpp/Authentication-AddPrivilegesToGroup
sidebar_label: "AddPrivilegesToGroup()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This operation adds privileges to a privilege group. | C++"
type: origin
token: shared-Authentication-AddPrivilegesToGroup
displayed_sidebar: cppSidebar

---

# AddPrivilegesToGroup()

This operation adds privileges to a privilege group.

```cpp
Status AddPrivilegesToGroup(const AddPrivilegesToGroupRequest& request)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = AddPrivilegesToGroupRequest()
    .WithGroupName(name)
    .WithPrivileges(privileges);
```

**REQUEST METHODS:**

- `WithGroupName(const std::string& name)`

    Set the name of the target privilege group for this operation.

- `SetGroupName(const std::string& name)`

    Set the name of the target privilege group for this operation.

- `WithPrivileges(std::set<std::string>&& privileges)`

    Sets the privileges to be added to the specified group.

- `SetPrivileges(std::set<std::string>&& privileges)`

    Sets the privileges to be added to the specified group.

- `AddPrivilege(const std::string& privilege)`

    Adds one privilege to be granted to the specified group.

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

std::set<std::string> privileges = {"Search", "Query"};
status = client->AddPrivilegesToGroup(
    milvus::AddPrivilegesToGroupRequest()
        .WithGroupName(privilege_group_name)
        .WithPrivileges(std::move(privileges))
);

if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
