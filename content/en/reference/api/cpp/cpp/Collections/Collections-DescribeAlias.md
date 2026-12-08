---
title: "DescribeAlias() | C++"
slug: /cpp/cpp/Collections-DescribeAlias
sidebar_label: "DescribeAlias()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "This operation returns the description of an alias. | C++"
type: docx
token: WGXadLPOjobTmnxp0oacSo1znEf
sidebar_position: 17
keywords: 
  - nearest neighbor search
  - Agentic RAG
  - rag llm architecture
  - private llms
  - zilliz
  - zilliz cloud
  - cloud
  - DescribeAlias()
  - cppv30
displayed_sidebar: cppSidebar

---

# DescribeAlias()

This operation returns the description of an alias.

```cpp
Status DescribeAlias(const DescribeAliasRequest& request, DescribeAliasResponse& response)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = DescribeAliasRequest()
    .WithDatabaseName(db_name)
    .WithAlias(alias);
```

**REQUEST METHODS:**

- `WithDatabaseName(const std::string& db_name)`

    Sets the target database name. The default database applies if it is empty.

- `SetDatabaseName(const std::string& db_name)`

    Set database name in which the collection is created.

- `WithAlias(const std::string& alias)`

    Sets the name of the alias.

- `SetAlias(const std::string& alias)`

    Set name of the alias.

**RETURNS:**

*[Status](./Client-Status)*

Returns a [Status](./Client-Status) indicating whether the operation succeeded. The alias description is carried in the response object.

- **response** (*DescribeAliasResponse*)

    - **Desc** (*const AliasDesc&*)

        Get alias description. The following members belong to `AliasDesc`.

        - **CollectionName** (*const std::string&*)

            Collection name associated with the alias.

        - **DatabaseName** (*const std::string&*)

            Database name which the alias belongs to.

        - **Name** (*const std::string&*)

            Alias name.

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

milvus::DescribeAliasResponse response;
status = client->DescribeAlias(
    milvus::DescribeAliasRequest()
        .WithAlias("my_alias"),
    response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
std::cout << "Alias: " << response.Desc().Name()
          << ", Collection: " << response.Desc().CollectionName() << std::endl;
```
