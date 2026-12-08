---
title: "CreateIndex() | C++"
slug: /cpp/cpp/Management-CreateIndex
sidebar_label: "CreateIndex()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、コレクションのベクトルフィールドまたはスカラーフィールドに 1 つ以上のインデックスを作成します。1 回の呼び出しで複数のインデックスを指定でき、同期モードでは、インデックスの構築が完了するまで呼び出しが待機します。 | C++"
type: docx
token: F2mid3PxKova16x44f8cyyIFnoe
sidebar_position: 3
keywords: 
  - nn search
  - llm eval
  - Sparse vs Dense
  - Dense ベクトル
  - zilliz
  - zilliz cloud
  - cloud
  - CreateIndex()
  - cppv30
displayed_sidebar: cppSidebar

---

# CreateIndex()

この操作は、コレクションのベクトルフィールドまたはスカラーフィールドに 1 つ以上のインデックスを作成します。1 回の呼び出しで複数のインデックスを指定でき、同期モードでは、インデックスの構築が完了するまで呼び出しが待機します。

推奨されるインデックス入力は [IndexParam](./Management-IndexParam) です。

```cpp
Status CreateIndex(const CreateIndexRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = CreateIndexRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithIndexParams(index_params)
    .AddIndexParam(index_param)
    .WithSync(sync)
    .WithTimeoutMs(timeout_ms);
```

**リクエストメソッド:**

- `WithDatabaseName(const std::string& db_name)`

    対象データベースの名前を設定します。名前が空の場合は、デフォルトのデータベースが使用されます。

- `SetDatabaseName(const std::string& db_name)`

    対象データベースの名前を設定します。名前が空の場合は、デフォルトのデータベースが使用されます。

- `WithCollectionName(const std::string& collection_name)`

    フィールドにインデックスを作成するコレクションの名前を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `WithIndexParams(std::vector<IndexParam>&& index_params)`

    作成するインデックスを設定します。作成時の入力として推奨されます。

- `SetIndexParams(std::vector<IndexParam>&& index_params)`

    作成するインデックスを設定します。作成時の入力として推奨されます。

- `AddIndexParam(IndexParam&& index_param)`

    作成するインデックスを 1 つ追加します。作成時の入力として推奨されます。

- `WithIndexes(std::vector<IndexDesc>&& indexes)`

    **非推奨。** 従来のインデックス記述子を設定します。代わりに `WithIndexParams()` を使用してください。

- `SetIndexes(std::vector<IndexDesc>&& indexes)`

    **非推奨。** 従来のインデックス記述子を設定します。代わりに `SetIndexParams()` を使用してください。

- `AddIndex(IndexDesc&& index)`

    **非推奨。** 従来のインデックス記述子を追加します。代わりに `AddIndexParam()` を使用してください。

- `WithSync(bool sync)`

    インデックスの構築が完了するまでクライアントが待機するかどうかを設定します。デフォルトは true です。false の場合、インデックスの構築の進行状況に関係なく、呼び出しは直ちに返されます。

- `SetSync(bool sync)`

    同期モードを設定します。デフォルト値は true です。true の場合、インデックスが準備完了になるまで待機します。false の場合、インデックスが準備完了かどうかに関係なく、直ちに返されます。

- `WithTimeoutMs(int64_t timeout_ms)`

    インデックスの構築を待機するタイムアウトをミリ秒単位で設定します。デフォルトは 60000 ms で、同期モードでのみ有効になります。値が 0 の場合は、インデックスの構築が完了するまで DescribeIndex() をポーリングします。正の値の場合は、指定した時間が経過すると CreateIndex() がタイムアウトステータスを返します。

- `SetTimeoutMs(int64_t timeout_ms)`

    タイムアウトをミリ秒単位で設定します。デフォルト値は 60000 ms です。Sync() が true の場合にのみ機能します。TimeoutMs が 0 の場合は、インデックスが完全に構築されるまで、CreateIndex() が DescribeIndex() を呼び出してロード状態を確認します。TimeoutMs が 0 より大きい場合は、一定の時間が経過すると CreateIndex() がループを終了し、処理がタイムアウトしたことを示すステータスを返します。

**戻り値:**

*[Status](./Client-Status)*

[Status](./Client-Status) を返し、インデックスが正常に作成されたかどうかを示します。

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を非 OK の [Status](./Client-Status) に変換します。パブリック API の呼び出しでは例外はスローされません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。

## 例\{#example}

接続済みの MilvusClientV2 で CreateIndex() を呼び出し、ベクトルフィールドに HNSW インデックスを構築し、準備が完了するまで待機します。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::IndexParam index("vector", "vector_idx", milvus::IndexType::HNSW, milvus::MetricType::L2);
index.AddExtraParam("M", "16");

status = client->CreateIndex(milvus::CreateIndexRequest()
                                 .WithCollectionName(collection_name)
                                 .WithSync(true)
                                 .AddIndexParam(std::move(index)));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
