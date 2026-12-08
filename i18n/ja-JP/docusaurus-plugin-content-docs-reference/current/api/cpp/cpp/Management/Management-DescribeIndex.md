---
title: "DescribeIndex() | C++"
slug: /cpp/cpp/Management-DescribeIndex
sidebar_label: "DescribeIndex()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、コレクション上のインデックスの説明を、そのパラメーターを含めて取得します。 | C++"
type: docx
token: WjEJdkVfTo20gWx0dWpcRy4Nnzh
sidebar_position: 4
keywords: 
  - ベクトルデータベースの仕組み
  - ベクトルDB比較
  - OpenAI ベクトル DB
  - 自然言語処理データベース
  - zilliz
  - zilliz cloud
  - クラウド
  - DescribeIndex()
  - cppv30
displayed_sidebar: cppSidebar

---

# DescribeIndex()

この操作は、コレクション上のインデックスの説明を、そのパラメーターを含めて取得します。

```cpp
Status DescribeIndex(const DescribeIndexRequest& request, DescribeIndexResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = DescribeIndexRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithFieldName(field_name)
    .WithIndexName(index_name)
    .WithTimestamp(ts);
```

**リクエストメソッド：**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空のままにすると、デフォルトのデータベースが使用されます。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合は、デフォルトのデータベースが使用されます。

- `WithCollectionName(const std::string& collection_name)`

    コレクションの名前を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `WithFieldName(const std::string& field_name)`

    インデックスが属するフィールドの名前を設定します。

- `SetFieldName(const std::string& field_name)`

    フィールドの名前を設定します。

- `WithIndexName(const std::string& index_name)`

    インデックスの名前を設定します。field_name と index_name の両方が指定されている場合、インデックス名が優先されます。

- `SetIndexName(const std::string& index_name)`

    インデックスの名前を設定します。注記：field_name と index_name の両方が指定されている場合、インデックス名が優先的に使用されます。

- `WithTimestamp(int64_t ts)`

    このタイムスタンプより前に生成されたセグメントのみがチェックされるように、タイムスタンプを設定します。この値がゼロの場合は、すべてのセグメントがチェックされます。

- `SetTimestamp(int64_t ts)`

    このタイムスタンプより前に生成されたセグメントのみがチェックされるように、タイムスタンプを設定します。この値がゼロの場合は、すべてのセグメントがチェックされます。

**戻り値：**

*[Status](./Client-Status)*

操作が成功したかどうかを示す [Status](./Client-Status) を返します。インデックスの説明は、response パラメーターとして渡された DescribeIndexResponse オブジェクトに格納されます。その Descs() は [IndexDesc](./Management-IndexDesc) エントリの一覧を公開します。

- **response** (*DescribeIndexResponse*)

    - **Descs** (*const std::ベクトル&lt;IndexDesc&gt;&*)

        インデックスの説明を取得します。各エントリは `IndexDesc` で、そのメンバーは個別のページで説明されています。
        [IndexDesc](./Management-IndexDesc) を参照してください。
**ERROR HANDLING:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて通知されます。SDK は内部例外を非 OK の [Status](./Client-Status) に変換します。パブリック API 呼び出しでは例外はスローされません。失敗の詳細を確認するには、`status.IsOk()` と `status.Message()` を調べてください。

## 例\{#example}

接続済みの MilvusClientV2 で DescribeIndex() を呼び出し、フィールドに構築されたインデックスの説明を取得します。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::DescribeIndexResponse response;
auto request = milvus::DescribeIndexRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithIndexName(index_name);
status = client->DescribeIndex(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
for (const auto& index_desc : response.Descs()) {
    std::cout << "IndexName: " << index_desc.IndexName() << std::endl;
    std::cout << "FieldName: " << index_desc.FieldName() << std::endl;
}
```
