---
title: "UpdatePassword() | C++"
slug: /cpp/cpp/Authentication-UpdatePassword
sidebar_label: "UpdatePassword()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation updates a user's password. | C++"
type: docx
token: Livud2dUIotCQbxD8SFc8oWwnGp
sidebar_position: 21
keywords: 
  - milvus vector database
  - milvus db
  - milvus vector db
  - Zilliz Cloud
  - zilliz
  - zilliz cloud
  - cloud
  - UpdatePassword()
  - cppv30
displayed_sidebar: cppSidebar

---

# UpdatePassword()

This operation updates a user's password.

```cpp
Status UpdatePassword(const UpdatePasswordRequest& request)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = UpdatePasswordRequest()
    .WithUserName(name)
    .WithOldPassword(password1)
    .WithNewPassword(password2)
    .WithDescription(description)
    .WithResetConnection(reset_connection);
```

**REQUEST METHODS:**

- `WithUserName(const std::string& name)`

    Sets the name of the user.

- `SetUserName(const std::string& name)`

    Set name of the user.

- `WithOldPassword(const std::string& password)`

    Sets the password of the user.

- `SetOldPassword(const std::string& password)`

    Set password of the user.

- `WithNewPassword(const std::string& password)`

    Sets the user's new password.

- `SetNewPassword(const std::string& password)`

    Set new password of the user.

- `WithDescription(const std::string& description)`

    Sets the description of the user.

- `SetDescription(const std::string& description)`

    Set description of the user.

- `WithResetConnection(bool reset_connection)`

    Whether to reset the client connection after the password is updated. The password is updated on the server before the reconnect is attempted. If the reconnect fails, the returned [Status](./Client-Status) reports that the password was updated but the connection must be re-established manually with the new credentials.

- `SetResetConnection(bool reset_connection)`

    Set whether to reset the current connection with the new credentials after the password is updated. When true, the client reconnects using the new password so subsequent RPCs keep working. Note: the password is updated on the server before the reconnect is attempted. If the reconnect fails, the returned [Status](./Client-Status) reports that the password was updated but the connection must be re-established manually with the new credentials.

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

status = client->UpdatePassword(
    milvus::UpdatePasswordRequest()
        .WithUserName(user_name)
        .WithOldPassword("P@ssw0rd!")
        .WithNewPassword("P@ssw1rd#")
);

if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
