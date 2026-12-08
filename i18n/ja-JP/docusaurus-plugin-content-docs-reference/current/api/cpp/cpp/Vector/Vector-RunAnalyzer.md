---
title: "RunAnalyzer() | C++"
slug: /cpp/cpp/Vector-RunAnalyzer
sidebar_label: "RunAnalyzer()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "アナライザーを実行します。分析結果のトークンを返します。 | C++"
type: docx
token: ACnNdxazbo8zRUx2zeMcmoN2nah
sidebar_position: 7
keywords: 
  - Pinecone ベクトルデータベース
  - 音声検索
  - セマンティック検索とは
  - 埋め込みモデル
  - zilliz
  - zilliz cloud
  - cloud
  - RunAnalyzer()
  - cppv30
displayed_sidebar: cppSidebar

---

# RunAnalyzer()

アナライザーを実行します。分析結果のトークンを返します。

```cpp
Status RunAnalyzer(const RunAnalyzerRequest& request, RunAnalyzerResponse& response)
```

## リクエスト構文\{#request-syntax}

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

**リクエストメソッド：**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。デフォルトは空です。これは、MilvusClient のデータベース名を使用することを意味します。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。デフォルトは空です。これは、MilvusClient のデータベース名を使用することを意味します。

- `WithCollectionName(std::string collection_name)`

    このコレクションの名前を設定します。空にすることはできません。

- `SetCollectionName(std::string collection_name)`

    このコレクションの名前を設定します。空にすることはできません。

- `WithFieldName(std::string field_name)`

    対象フィールドの名前を設定します。空にすることはできません。

- `SetFieldName(std::string field_name)`

    対象フィールドの名前を設定します。空にすることはできません。

- `WithTexts(const std::vector<std::string>& texts)`

    分析するテキストを設定します。

- `SetTexts(const std::vector<std::string>& texts)`

    分析するテキストを設定します。

- `AddText(std::string text)`

    分析するテキストを追加します。

- `AddAnalyzerName(std::string name)`

    アナライザーを指定します。

- `SetAnalyzerNames(const std::vector<std::string>& names)`

    アナライザーを指定します。

- `WithAnalyzerParams(const nlohmann::json& params)`

    アナライザーのパラメーターを設定します。

- `SetAnalyzerParams(const nlohmann::json& params)`

    アナライザーのパラメーターを設定します。

- `WithDetail(bool with_detail)`

    結果に詳細を含めます。

- `WithHash(bool with_hash)`

    結果にハッシュ値を含めます。

**戻り値：**

*[Status](./Client-Status)*

操作が成功したかどうかを示すステータスを返します。

- **response** (*RunAnalyzerResponse*)

    - **Results** (*const AnalyzerResults&*)

        アナライザーの結果を取得します。以下のメンバーは `AnalyzerResults` に属します。

        - **Tokens** (*const std::ベクトル&lt;AnalyzerToken&gt;&*)

            分析対象のトークンを設定します。各エントリーは、以下のメンバーを持つ `AnalyzerToken` です。

            - **token_** (*std::string*)

                分析されたトークンのテキスト。

            - **start_offset_** (*int64_t*)

                元のテキストにおけるトークンの開始文字オフセット。

            - **end_offset_** (*int64_t*)

                元のテキストにおけるトークンの終了文字オフセット。

            - **position_** (*int64_t*)

                トークンシーケンスにおけるトークンの位置。

            - **position_length_** (*int64_t*)

                トークンがまたがるトークン位置の数。

            - **hash_** (*uint32_t*)

                トークンのハッシュ値。ハッシュ値が要求された場合に含まれます。

**エラーハンドリング：**

- **[Status](./Client-Status)**

    失敗は、返される [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細については、`status.IsOk()` および `status.Message()` を確認してください。

## 例\{#example}

MilvusClientV2 に接続した後で、RunAnalyzer() を使用します。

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
