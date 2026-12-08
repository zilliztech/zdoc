---
title: "DropRole() | C++"
slug: /cpp/cpp/Authentication-DropRole
sidebar_label: "DropRole()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "This operation drops a role. | C++"
type: docx
token: QRNudMVJXoG1flxBkEocI2pynef
sidebar_position: 9
keywords: 
  - Dense vector
  - Hierarchical Navigable Small Worlds
  - Dense embedding
  - Faiss vector database
  - zilliz
  - zilliz cloud
  - cloud
  - DropRole()
  - cppv30
displayed_sidebar: cppSidebar

---

# DropRole()

This operation drops a role.

```cpp
Status DropRole(const DropRoleRequest& request)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = DropRoleRequest()
    .WithRoleName(name)
    .WithForceDrop(force_drop);
```

**REQUEST METHODS:**

- `WithRoleName(const std::string& name)`

    Sets the name of the role.

- `SetRoleName(const std::string& name)`

    Set name of the role.

- `WithForceDrop(bool force_drop)`

    Sets the flag whether to force drop the role.

- `SetForceDrop(bool force_drop)`

    Set the flag whether to force drop the role.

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

status = client->DropRole(
    milvus::DropRoleRequest()
        .WithRoleName(role_name)
        .WithForceDrop(false)
);

if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
