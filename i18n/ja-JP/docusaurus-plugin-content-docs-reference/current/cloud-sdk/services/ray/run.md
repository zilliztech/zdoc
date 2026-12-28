---
title: "run() | Cloud"
slug: /cloud-sdk/services/ray/run
sidebar_label: "run()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Python 関数をクラスター側の Ray ドライバータスクとして実行します。`num_cpus` は Ray ヘッド上でデフォルト `0` になります。 | Cloud"
sidebar_position: 437
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# run()

Python 関数をクラスター側の Ray ドライバータスクとして実行します。`num_cpus` は Ray ヘッド上でデフォルト `0` になります。

アクティブな Ray セッションがこのクライアントによって `connect()` 経由で管理されている場合、`run()` はまず `ComputeProxy/Prepare` でクラスタの準備状況を確認し、クラスタがアイドル状態により回収または置換されていた場合は自動的に再接続するため、Ray Client の 24 時間の再接続待機ループを回避できます。

## Request syntax\{#request-syntax}

```python
run(
    fn: Callable[..., _R],
    num_cpus: float = 0,
    **kwargs,
) -> _R
```

**PARAMETERS:**

- **fn** (*Callable[..., _R]*) -

    **[REQUIRED]**

    クラスタ上で Ray ドライバータスクとして実行する Python の呼び出し可能オブジェクト。
- **num_cpus** (*float*) -

    Ray ドライバータスクに予約する CPU 数。デフォルトは `0`（Ray ヘッド）。
- **kwargs** -

    基盤となるクライアントまたは操作に渡される追加のキーワード引数。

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

*_R*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.ray.run(lambda: "hello from Ray", num_cpus=0)
```
