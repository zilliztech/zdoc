---
title: "status() | Cloud"
slug: /cloud-sdk/services/spark/status
sidebar_label: "status()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "クラスターを作成せずに、ComputeProxy/Status を介して現在の Spark クラスターのステータスを読み取ります。 | Cloud"
sidebar_position: 503
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# status()

クラスターを作成せずに、ComputeProxy/Status を介して現在の Spark クラスターのステータスを読み取ります。

呼び出し元にアクティブな Spark クラスターが存在しない場合、``ClusterStatus(state="STATUS_STATE_NOT_FOUND", exists=False, running=False, ...)`` を返します。PySpark がインストールされている必要はありません。

## Request syntax\{#request-syntax}

```python
status(
    rpc_timeout: float = 30,
    target: str | None = None,
    insecure: bool | None = None,
    channel_options: Sequence[tuple[str, Any]] | None = None,
    root_certificates: bytes | None = None,
) -> ClusterStatus
```

**PARAMETERS:**

- **rpc_timeout** (*float*) -

    gRPC 呼び出しのタイムアウト（秒）。
- **target** (*str | None*) -

    明示的な gRPC ターゲットエンドポイント。
- **insecure** (*bool | None*) -

    安全でない（平文の）gRPC チャネルを使用します。
- **channel_options** (*Sequence[tuple[str, Any]] | None*) -

    追加の gRPC チャネルオプションを `(name, value)` のペアとして指定します。
- **root_certificates** (*bytes | None*) -

    TLS 検証用の PEM エンコードされたルート証明書。

**TRANSPORT PARAMETERS:**

トランスポート用のキーワード引数は上記のパラメータ一覧から省略されています。メソッドシグネチャに、そのメソッドが受け付ける引数が示されています。

- **extra_query** (*Mapping[str, Any] | None*) -

    リクエストクエリにマージされる追加のクエリ文字列パラメータ。リージョンプレーン操作では、クライアントの `project_id` または `region_id` と競合する値は `ContextMismatchError` を発生させます。
- **extra_body** (*Mapping[str, Any] | None*) -

    ボディを送信する操作で、リクエストボディにマージされる追加の JSON ボディフィールド。
- **extra_headers** (*Mapping[str, str] | None*) -

    リクエストヘッダーにマージされる追加の HTTP ヘッダー。
- **return_raw** (*bool*) -

    アンラップされた `data` ペイロードではなく、完全なレスポンスエンベロープ（`code` と `data`）を返します。`iter_*` ヘルパーでは受け付けられません。
- **timeout** (*float | tuple[float, float] | None*) -

    リクエストのタイムアウト（秒単位）（`(connect, read)` タプルまたは単一の値）。connect ヘルパーでは、基盤となるクライアントに渡されます。`None` の場合はクライアントのデフォルト（HTTP では `(10.0, 60.0)`、SSE リクエストでは `(10.0, 310.0)`）が使用されます。`poll_interval` も受け付けるポーリングヘルパーでは、`timeout` が待機全体を制限し、`request_timeout` が各 HTTP リクエストを制限します。
- **max_pages** (*int*) -

    `iter_*` ヘルパーがたどるページの最大数。
- **poll_interval** (*float*) -

    終了状態を待機するヘルパーで、ステータスポーリング間の遅延（秒）。
- **stream** (*bool*) -

    ストリーミングメソッドでストリーミングレスポンスを要求します。

HTTP `GET` リクエストは、タイムアウト、接続エラー、および HTTP `500`/`502`/`503`/`504` の場合に、指数バックオフ（`0.5s`、`1.0s`）で最大 3 回試行されるまで再試行されます。その他のメソッドは自動的には再試行されません。

**RETURN TYPE:**

*ClusterStatus*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.spark.status()
```
