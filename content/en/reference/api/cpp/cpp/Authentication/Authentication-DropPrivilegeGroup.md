---
title: "DropPrivilegeGroup() | C++"
slug: /cpp/cpp/Authentication-DropPrivilegeGroup
sidebar_label: "DropPrivilegeGroup()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Drop a privilege group. | C++"
type: origin
token: shared-Authentication-DropPrivilegeGroup
displayed_sidebar: cppSidebar

---

# DropPrivilegeGroup()

Drop a privilege group.

```cpp
Status DropPrivilegeGroup(const DropPrivilegeGroupRequest& request)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = DropPrivilegeGroupRequest()
    .WithGroupName(name);
```

**REQUEST METHODS:**

- `WithGroupName(const std::string& name)`

    Sets the name of the privilege group.

- `SetGroupName(const std::string& name)`

    Set name of the privilege group.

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

status = client->DropPrivilegeGroup(
    milvus::DropPrivilegeGroupRequest()
        .WithGroupName(privilege_group_name)
);

if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
