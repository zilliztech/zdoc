---
title: "RevokeRole() | C++"
slug: /cpp/cpp/Authentication-RevokeRole
sidebar_label: "RevokeRole()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "This operation revokes a role from a user. | C++"
type: docx
token: EyJ4d9M4joZE3WxIoIac1hTNnng
sidebar_position: 19
keywords: 
  - Similarity Search
  - multimodal RAG
  - llm hallucinations
  - hybrid search
  - zilliz
  - zilliz cloud
  - cloud
  - RevokeRole()
  - cppv30
displayed_sidebar: cppSidebar

---

# RevokeRole()

This operation revokes a role from a user.

```cpp
Status RevokeRole(const RevokeRoleRequest& request)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = RevokeRoleRequest()
    .WithUserName(name)
    .WithRoleName(name);
```

**REQUEST METHODS:**

- `WithUserName(const std::string& name)`

    Sets the name of the target user of this operation.

- `SetUserName(const std::string& name)`

    Set name of the user, grant a role to this user.

- `WithRoleName(const std::string& name)`

    Sets the name of the role to be revoked.

- `SetRoleName(const std::string& name)`

    Set name of the role.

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

status = client->RevokeRole(
    milvus::RevokeRoleRequest()
        .WithUserName(user_name)
        .WithRoleName(role_name)
);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
