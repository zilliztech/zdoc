---
title: "ListPersistentSegments() | C++"
slug: /cpp/cpp/Management-ListPersistentSegments
sidebar_label: "ListPersistentSegments()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、データノードから永続化されたセグメントの情報を取得します。 | C++"
type: docx
token: XhwtdeOEmoyc9YxuVpqck1ejnNe
sidebar_position: 16
keywords: 
  - multimodal RAG
  - llm hallucinations
  - hybrid search
  - lexical search
  - zilliz
  - zilliz cloud
  - cloud
  - ListPersistentSegments()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListPersistentSegments()

この操作は、データノードから永続化されたセグメントの情報を取得します。

```cpp
Status ListPersistentSegments(const ListPersistentSegmentsRequest& request, ListPersistentSegmentsResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = ListPersistentSegmentsRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(name);
```

**リクエストメソッド:**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合はデフォルトのデータベースが適用されます。

- `SetDatabaseName(const std::string& db_name)`

    コレクションを作成するデータベース名を設定します。

- `WithCollectionName(const std::string& name)`

    コレクション名を設定します。

- `SetCollectionNames(const std::string& name)`

    コレクション名を設定します。

**戻り値:**

*[Status](./Client-Status)*

操作が成功したかどうかを示す [Status](./Client-Status) を返します。永続化されたセグメントの情報は、レスポンスオブジェクトに格納されます。

- **response** (*ListPersistentSegmentsResponse*)

    - **Result** (*const std::ベクトル&lt;SegmentInfo&gt;&*)

        セグメントの情報を取得します。各エントリは、以下のメンバーを持つ `SegmentInfo` です。

        - **CollectionID** (*int64_t*)

            セグメントが属するコレクション ID です。

        - **CollectionName** (*const std::string&*)

            セグメントが属するコレクション名です。

        - **IsSorted** (*bool*)

            セグメントがソートされているかどうかを示します。

        - **Level** (*SegmentLevel*)

            セグメントのレベルです。
            SegmentLevel を参照してください。

        - **PartitionID** (*int64_t*)

            セグメントが属するパーティション ID です。

        - **RowCount** (*int64_t*)

            セグメントの行数です。

        - **SegmentID** (*int64_t*)

            セグメントの ID です。

        - **State** (*SegmentState*)

            セグメントの現在の状態です。
            SegmentState を参照してください。

        - **StorageVersion** (*int64_t*)

            セグメントのストレージバージョンです。

**エラーハンドリング:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。詳細は、[Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::ListPersistentSegmentsResponse response;
status = client->ListPersistentSegments(
    milvus::ListPersistentSegmentsRequest()
        .WithCollectionName("my_collection"),
    response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
std::cout << "Segment count: " << response.Result().size() << std::endl;
```
