---
title: "SetRetryParam() | C++"
slug: /cpp/cpp/Client-SetRetryParam
sidebar_label: "SetRetryParam()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、各 RPC 呼び出しのリトライルールをリセットします。 | C++"
type: docx
token: IR7hd6VQcoQPg3xNzL2cBw6Nn7f
sidebar_position: 11
keywords: 
  - マルチモーダルベクトルデータベース検索
  - Retrieval Augmented Generation
  - 大規模言語モデル
  - ベクトル化
  - zilliz
  - zilliz cloud
  - cloud
  - SetRetryParam()
  - cppv30
displayed_sidebar: cppSidebar

---

# SetRetryParam()

この操作は、各 RPC 呼び出しのリトライルールをリセットします。

```cpp
Status SetRetryParam(const RetryParam& retry_param)
```

**パラメータ:**

- **retry_param** (*const RetryParam&*)

    リトライパラメータを設定します。

### RetryParam\{#retryparam}

このクラスは、`SetRetryParam()` に渡されるリトライパラメータを保持します。レート制限応答などの再試行可能なサーバーエラーが発生すると、SDK はこれらのパラメータに従って RPC 呼び出しを自動的に再発行します。ネットワークエラーおよび回復不可能なエラーは再試行されません。

```cpp
RetryParam param;
```

**メソッド:**

- `WithMaxRetryTimes(uint64_t max_retry_times)`

    リトライの最大試行回数を設定します。デフォルト: `75`。

- `SetMaxRetryTimes(uint64_t max_retry_times)`

    リトライの最大試行回数を設定します。

- `WithMaxRetryTimeoutMs(uint64_t max_retry_timeout_ms)`

    すべてのリトライ試行にわたる全体のタイムアウトをミリ秒単位で設定します。この制限を超えると、`WithMaxRetryTimes()` の値に関係なく、以降のリトライは行われません。値 `0` は、タイムアウトが適用されないことを意味します。デフォルト: `0`。

- `SetMaxRetryTimeoutMs(uint64_t max_retry_timeout_ms)`

    すべてのリトライ試行にわたる全体のタイムアウトをミリ秒単位で設定します。

- `WithInitialBackOffMs(uint64_t initial_backoff_ms)`

    最初のリトライ前の初期待機間隔をミリ秒単位で設定します。`0` より大きい必要があります。デフォルト: `10`。

- `SetInitialBackOffMs(uint64_t initial_backoff_ms)`

    最初のリトライ前の初期待機間隔をミリ秒単位で設定します。

- `WithMaxBackOffMs(uint64_t max_backoff_ms)`

    リトライ間の最大待機間隔をミリ秒単位で設定します。バックオフは試行ごとに `WithBackOffMultiplier()` の倍率で増加しますが、この値が上限となります。`0` より大きい必要があります。デフォルト: `3000`。

- `SetMaxBackOffMs(uint64_t max_backoff_ms)`

    リトライ間の最大待機間隔をミリ秒単位で設定します。

- `WithBackOffMultiplier(uint64_t backoff_multiplier)`

    各リトライ後に現在のバックオフ間隔に適用される乗数を設定します。たとえば、乗数が `3` の場合、後続の各試行で待機時間が 3 倍になります。`0` より大きい必要があります。デフォルト: `3`。

- `SetBackOffMultiplier(uint64_t backoff_multiplier)`

    各リトライ後に現在のバックオフ間隔に適用される乗数を設定します。

- `WithRetryOnRateLimit(bool retry_on_ratelimit)`

    `true` の場合、サーバーからのレート制限エラーによってリトライが実行されます。デフォルト: `true`。

- `SetRetryOnRateLimit(bool retry_on_ratelimit)`

    `true` の場合、サーバーからのレート制限エラーによってリトライが実行されます。

## リクエスト構文\{#request-syntax}

```cpp
auto status = client->SetRetryParam(retry_param);
```

**リクエストメソッド:**

該当しません。この操作は `RetryParam` を直接受け取り、リクエストビルダーメソッドはありません。

**戻り値:**

*[Status](./Client-Status)*

`status.IsOk()` を確認して、成功したかどうかを判定します。

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を介して報告されます。SDK は内部例外を非 OK の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細を確認するには、`status.IsOk()` と `status.Message()` を調べてください。[Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::RetryParam retry_param;
retry_param.WithMaxRetryTimes(10)
           .WithInitialBackOffMs(100)
           .WithMaxBackOffMs(5000)
           .WithBackOffMultiplier(2)
           .WithRetryOnRateLimit(true);

status = client->SetRetryParam(retry_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
