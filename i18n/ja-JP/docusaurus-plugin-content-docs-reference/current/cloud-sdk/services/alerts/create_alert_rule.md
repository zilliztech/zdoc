---
title: "create_alert_rule() | Cloud"
slug: /cloud-sdk/services/alerts/create_alert_rule
sidebar_label: "create_alert_rule()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "`/v2/alertRules` への `POST` リクエストでアラートルールを作成します。 | Cloud"
sidebar_position: 40
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_alert_rule()

`/v2/alertRules` への `POST` リクエストでアラートルールを作成します。

## Request syntax\{#request-syntax}

```python
create_alert_rule(
    project_id: str,
    enabled: bool,
    send_resolved: bool,
    level: str,
    metric_name: str,
    comparison_method: str,
    actions: list[Mapping[str, Any]],
    rule_name: str | None = None,
    metric_unit: str | None = None,
    window_size: str | None = None,
    threshold: str | None = None,
    target_instance_ids: list[str] | None = None,
    repeat_interval_seconds: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/alertRules`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**

    アラートルールが作成される Zilliz Cloud プロジェクトの識別子。
- **enabled** (*bool*) -

    **[REQUIRED]**

    新しいアラートルールを有効にするかどうかを制御します。
- **send_resolved** (*bool*) -

    **[REQUIRED]**

    アラートルールが解決したときに通知を送信するかどうかを制御します。
- **level** (*str*) -

    **[REQUIRED]**

    アラートルールに割り当てる重大度。`WARNING` または `CRITICAL` のいずれかです。
- **metric_name** (*str*) -

    **[REQUIRED]**

    このアラートルールが監視するメトリクス。
- **comparison_method** (*str*) -

    **[REQUIRED]**

    アラートルールが監視対象のメトリクスをしきい値と比較するために使用する演算子。
- **actions** (*list[Mapping[str, Any]]*) -

    **[REQUIRED]**

    アラートルールが発火したときに実行するアクションのリスト。
- **rule_name** (*str | None*) -

    アラートルールに割り当てる任意の名前。
- **metric_unit** (*str | None*) -

    監視対象のアラートメトリクスの計測単位。
- **window_size** (*str | None*) -

    アラートルールが使用する時間枠（分単位）。
- **threshold** (*str | None*) -

    アラートルールが比較するしきい値。
- **target_instance_ids** (*list[str] | None*) -

    アラートルールの対象となるクラスターのID。
- **repeat_interval_seconds** (*int | None*) -

    アラートの通知を繰り返す最短間隔（秒単位）。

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

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.alerts.create_alert_rule(
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
        rule_name="high-cpu",
        level="WARNING",
        metric_name="cpu_usage",
        comparison_method="GREATER_THAN",
        threshold="80",
        window_size="5",
        metric_unit="percent",
        enabled=True,
        send_resolved=True,
        actions=[{"type": "EMAIL", "config": {"recipients": ["ops@example.com"]}}],
    )
```
