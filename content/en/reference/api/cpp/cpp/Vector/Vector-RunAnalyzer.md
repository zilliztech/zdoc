---
title: "RunAnalyzer() | C++"
slug: /cpp/cpp/Vector-RunAnalyzer
sidebar_label: "RunAnalyzer()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "Run analyzer. Return result tokens of analysis. | C++"
type: docx
token: ACnNdxazbo8zRUx2zeMcmoN2nah
sidebar_position: 7
keywords: 
  - Pinecone vector database
  - Audio search
  - what is semantic search
  - Embedding model
  - zilliz
  - zilliz cloud
  - cloud
  - RunAnalyzer()
  - cppv30
displayed_sidebar: cppSidebar

---

# RunAnalyzer()

Run analyzer. Return result tokens of analysis.

```cpp
Status RunAnalyzer(const RunAnalyzerRequest& request, RunAnalyzerResponse& response)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = RunAnalyzerRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithFieldName(field_name)
    .WithTexts(texts)
    .AddText(text)
    .AddAnalyzerName(name)
    .WithAnalyzerParams(params)
    .WithDetail(with_detail)
    .WithHash(with_hash);
```

**REQUEST METHODS:**

- `WithDatabaseName(const std::string& db_name)`

    Set target db name, default is empty, means use the db name of MilvusClient.

- `SetDatabaseName(const std::string& db_name)`

    Set target db name, default is empty, means use the db name of MilvusClient.

- `WithCollectionName(std::string collection_name)`

    Set name of this collection, cannot be empty.

- `SetCollectionName(std::string collection_name)`

    Set name of this collection, cannot be empty.

- `WithFieldName(std::string field_name)`

    Set name of the target field, cannot be empty.

- `SetFieldName(std::string field_name)`

    Set name of the target field, cannot be empty.

- `WithTexts(const std::vector<std::string>& texts)`

    Set texts to be analyzed.

- `SetTexts(const std::vector<std::string>& texts)`

    Set texts to be analyzed.

- `AddText(std::string text)`

    Add text for analyze.

- `AddAnalyzerName(std::string name)`

    Specify an analyzer.

- `SetAnalyzerNames(const std::vector<std::string>& names)`

    Specify the analyzers.

- `WithAnalyzerParams(const nlohmann::json& params)`

    Set analyzer parameters.

- `SetAnalyzerParams(const nlohmann::json& params)`

    Set analyzer parameters.

- `WithDetail(bool with_detail)`

    Include details in the results.

- `WithHash(bool with_hash)`

    Include hash values in the results.

**RETURNS:**

*[Status](./Client-Status)*

Returns a status indicating whether the operation succeeded.

- **response** (*RunAnalyzerResponse*)

    - **Results** (*const AnalyzerResults&*)

        Get results of analyzer. The following members belong to `AnalyzerResults`.

        - **Tokens** (*const std::vector&lt;AnalyzerToken&gt;&*)

            Set tokens to be analyzed. Each entry is an `AnalyzerToken` with the following members.

            - **token_** (*std::string*)

                The analyzed token text.

            - **start_offset_** (*int64_t*)

                Start character offset of the token in the original text.

            - **end_offset_** (*int64_t*)

                End character offset of the token in the original text.

            - **position_** (*int64_t*)

                Position of the token in the token sequence.

            - **position_length_** (*int64_t*)

                Number of token positions spanned by the token.

            - **hash_** (*uint32_t*)

                Hash value of the token, included when hash values are requested.

**ERROR HANDLING:**

- **[Status](./Client-Status)**

    Failures are reported through the returned [Status](./Client-Status). The SDK converts internal exceptions into a non-OK [Status](./Client-Status); public API calls do not throw. Inspect `status.IsOk()` and `status.Message()` for failure details.

## Example\{#example}

Use RunAnalyzer() after connecting a MilvusClientV2.

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::RunAnalyzerRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithFieldName(field_name);
milvus::RunAnalyzerResponse response;
status = client->RunAnalyzer(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
