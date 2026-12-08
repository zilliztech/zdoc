---
title: "DescribeUser() | C++"
slug: /cpp/cpp/Authentication-DescribeUser
sidebar_label: "DescribeUser()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation provides the details of the specified user, including the roles granted to them. | C++"
type: docx
token: WqOudbitToLoSRx9faGctun6nlf
sidebar_position: 7
keywords: 
  - cosine distance
  - what is a vector database
  - vectordb
  - multimodal vector database retrieval
  - zilliz
  - zilliz cloud
  - cloud
  - DescribeUser()
  - cppv30
displayed_sidebar: cppSidebar

---

# DescribeUser()

This operation provides the details of the specified user, including the roles granted to them.

```cpp
Status DescribeUser(const DescribeUserRequest& request, DescribeUserResponse& response)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = DescribeUserRequest()
    .WithUserName(name);
```

**REQUEST METHODS:**

- `WithUserName(const std::string& name)`

    Sets the name of the user to describe.

- `SetUserName(const std::string& name)`

    Set name of the user.

**RETURNS:**

*[Status](./Client-Status)*

Returns a status indicating whether the operation succeeded.

- **response** (*DescribeUserResponse*)

    - **Desc** (*const UserDesc&*)

        Get user description. The following members belong to `UserDesc`.

        - **Name** (*const std::string&*)

            The username.

        - **Description** (*const std::string&*)

            Get the user description.

        - **Roles** (*const std::vector&lt;std::string&gt;&*)

            List of role names assigned to the user.

**ERROR HANDLING:**

- **[Status](./Client-Status)**

    Failures are reported through the returned [Status](./Client-Status). The SDK converts internal exceptions into a non-OK [Status](./Client-Status); public API calls do not throw. Inspect `status.IsOk()` and `status.Message()` for failure details. See [Status](./Client-Status).

## Example\{#example}

The following example demonstrates how to use DescribeUser() to retrieve a user's details.

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::DescribeUserRequest()
    .WithUserName(name);
milvus::DescribeUserResponse response;
status = client->DescribeUser(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
