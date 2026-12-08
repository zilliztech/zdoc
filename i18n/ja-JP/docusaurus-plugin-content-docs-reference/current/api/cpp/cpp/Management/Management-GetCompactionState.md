---
title: "GetCompactionState() | C++"
slug: /cpp/cpp/Management-GetCompactionState
sidebar_label: "GetCompactionState()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、Compaction ジョブのステータスを取得します。 | C++"
type: docx
token: G7OGdOxABoDWKMxUZDncelbanEd
sidebar_position: 10
keywords: 
  - 動画類似検索
  - ベクトル検索
  - 音声類似検索
  - Elastic ベクトルデータベース
  - zilliz
  - zilliz cloud
  - cloud
  - GetCompactionState()
  - cppv30
displayed_sidebar: cppSidebar

---

# GetCompactionState()

この操作は、Compaction ジョブのステータスを取得します。

```cpp
Status GetCompactionState(const GetCompactionStateRequest& request, GetCompactionStateResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = GetCompactionStateRequest()
    .WithCompactionID(id);
```

**リクエストメソッド:**

- `WithCompactionID(int64_t id)`

    `Compact()` で返される Compaction ジョブ ID を設定します。

- `SetCompactionID(int64_t id)`

    `Compact()` で返される Compaction ジョブ ID を設定します。

**戻り値:**

*[Status](./Client-Status)*

操作が成功したかどうかを示す [Status](./Client-Status) を返します。Compaction の状態はレスポンスオブジェクトに格納されます。

- **response** (*GetCompactionStateResponse*)

    - **State** (*const CompactionState&*)

        Compaction の状態を取得します。次のメンバーは `CompactionState` に属します。

        - **CompletedPlan** (*int64_t*)

            完了したプランの数です。

        - **ExecutingPlan** (*int64_t*)

            実行中のプラン ID です。

        - **FailedPlan** (*int64_t*)

            失敗したプランの数です。

        - **State** (*CompactionStateCode*)

            Compaction の状態コードです。
            [CompactionStateCode](./Management-CompactionStateCode) を参照してください。

        - **TimeoutPlan** (*int64_t*)

            タイムアウトしたプランの数です。

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しでは例外はスローされません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。詳細は、[Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

int64_t compaction_id = 12345;  // obtained from Compact()

milvus::GetCompactionStateResponse response;
status = client->GetCompactionState(
    milvus::GetCompactionStateRequest()
        .WithCompactionID(compaction_id),
    response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
std::cout << "State: " << static_cast<int>(response.State().State()) << std::endl;
```
