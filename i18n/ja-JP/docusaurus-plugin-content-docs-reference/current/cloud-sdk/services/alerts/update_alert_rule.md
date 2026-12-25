---
title: "update_alert_rule() | Cloud"
slug: /cloud-sdk/services/alerts/update_alert_rule
sidebar_label: "update_alert_rule()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "`/v2/alertRules/{ALERT_RULE_ID}` への `PUT` リクエストを送信してアラートルールを更新します。 | Cloud"
sidebar_position: 45
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# update_alert_rule()

`/v2/alertRules/{ALERT_RULE_ID}` への `PUT` リクエストを送信してアラートルールを更新します。

## Request syntax\{#request-syntax}

```python
update_alert_rule(
    alert_rule_id: str,
    enabled: bool,
    send_resolved: bool,
    level: str,
    metric_name: str,
    comparison_method: str,
    actions: list[Mapping[str, Any]],
    rule_name: str | None = None,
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

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `PUT /v2/alertRules/{ALERT_RULE_ID}`

**PARAMETERS:**

- **alert_rule_id** (*str*) -

    **[REQUIRED]**

    アラートルールのID。
- **enabled** (*bool*) -

    **[REQUIRED]**

    アラートルールを有効にするかどうかを制御します。
- **send_resolved** (*bool*) -

    **[REQUIRED]**

    アラートルールがアラートの解決時に通知を送信するかどうか。
- **level** (*str*) -

    **[REQUIRED]**

    アラートルールの重大度レベル: `WARNING` または `CRITICAL`。
- **metric_name** (*str*) -

    **[REQUIRED]**

    アラートルールが監視するメトリクスの名前。
- **comparison_method** (*str*) -

    **[REQUIRED]**

    アラートルールが監視対象メトリクスを評価する際に使用する比較演算子。
- **actions** (*list[Mapping[str, Any]]*) -

    **[REQUIRED]**

    アラートルールがトリガーされたときに実行するアクション。
- **rule_name** (*str | None*) -

    アラートルールに割り当てられた名前。
- **window_size** (*str | None*) -

    アラートルールの時間ウィンドウ（分単位）。
- **threshold** (*str | None*) -

    アラートルールが監視対象メトリクスと比較するしきい値。
- **target_instance_ids** (*list[str] | None*) -

    アラートルールの対象となるクラスタID。
- **repeat_interval_seconds** (*int | None*) -

    アラートルールからの繰り返し通知間の最小間隔（秒単位）。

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
    result = client.alerts.update_alert_rule(
        alert_rule_id="rule-xxxxxxxx",
        rule_name="high-cpu",
        level="CRITICAL",
        metric_name="cpu_usage",
        comparison_method="GREATER_THAN",
        threshold="90",
        window_size="5",
        enabled=True,
        send_resolved=True,
        actions=[{"type": "EMAIL", "config": {"recipients": ["ops@example.com"]}}],
    )
```
