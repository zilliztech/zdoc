---
title: "RunAnalyzer() | C++"
slug: /cpp/cpp/Vector-RunAnalyzer
sidebar_label: "RunAnalyzer()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "运行 Analyzer。返回分析结果的 token。 | C++"
type: docx
token: ACnNdxazbo8zRUx2zeMcmoN2nah
sidebar_position: 7
keywords: 
  - Pinecone 向量 Database
  - 音频搜索
  - 什么是语义搜索
  - Embedding 模型
  - zilliz
  - Zilliz Cloud
  - 云
  - RunAnalyzer()
  - cppv30
displayed_sidebar: cppSidebar

---

# RunAnalyzer()

运行 Analyzer。返回分析结果的 token。

```cpp
Status RunAnalyzer(const RunAnalyzerRequest& request, RunAnalyzerResponse& response)
```

## 请求语法\{#request-syntax}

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

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 名称；默认为空，表示使用 MilvusClient 的 Database 名称。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称；默认为空，表示使用 MilvusClient 的 Database 名称。

- `WithCollectionName(std::string collection_name)`

    设置此 Collection 的名称，不能为空。

- `SetCollectionName(std::string collection_name)`

    设置此 Collection 的名称，不能为空。

- `WithFieldName(std::string field_name)`

    设置目标字段的名称，不能为空。

- `SetFieldName(std::string field_name)`

    设置目标字段的名称，不能为空。

- `WithTexts(const std::vector<std::string>& texts)`

    设置要分析的文本。

- `SetTexts(const std::vector<std::string>& texts)`

    设置要分析的文本。

- `AddText(std::string text)`

    添加要分析的文本。

- `AddAnalyzerName(std::string name)`

    指定 Analyzer。

- `SetAnalyzerNames(const std::vector<std::string>& names)`

    指定 Analyzer。

- `WithAnalyzerParams(const nlohmann::json& params)`

    设置 Analyzer 参数。

- `SetAnalyzerParams(const nlohmann::json& params)`

    设置 Analyzer 参数。

- `WithDetail(bool with_detail)`

    在结果中包含详细信息。

- `WithHash(bool with_hash)`

    在结果中包含哈希值。

**返回值：**

*[Status](./Client-Status)*

返回一个状态，指示操作是否成功。

- **response** (*RunAnalyzerResponse*)

    - **Results** (*const AnalyzerResults&*)

        获取 Analyzer 的结果。以下成员属于 `AnalyzerResults`。

        - **Tokens** (*const std::vector&lt;AnalyzerToken&gt;&*)

            设置要分析的 token。每个条目都是一个 `AnalyzerToken`，包含以下成员。

            - **token_** (*std::string*)

                分析后的 token 文本。

            - **start_offset_** (*int64_t*)

                token 在原始文本中的起始字符偏移量。

            - **end_offset_** (*int64_t*)

                token 在原始文本中的结束字符偏移量。

            - **position_** (*int64_t*)

                该 token 在 token 序列中的位置。

            - **position_length_** (*int64_t*)

                该 token 跨越的 token 位置数量。

            - **hash_** (*uint32_t*)

                token 的哈希值，在请求哈希值时包含。

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。

## 示例\{#example}

连接 MilvusClientV2 后，请使用 RunAnalyzer()。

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
