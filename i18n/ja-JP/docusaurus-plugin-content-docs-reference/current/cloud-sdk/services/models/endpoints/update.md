---
title: "update() | Cloud"
slug: /cloud-sdk/services/models/endpoints/update
sidebar_label: "update()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "`PATCH /v2/models/endpoints/{endpointId}` を使用して、プロジェクトにスコープされたモデルエンドポイントを変更します。 | Cloud"
sidebar_position: 402
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# update()

`PATCH /v2/models/endpoints/{endpointId}` を使用して、プロジェクトにスコープされたモデルエンドポイントを変更します。

## Request syntax\{#request-syntax}

```python
update(
    endpoint_id: str,
    upstream_model: str | None = None,
    credential_id: str | None = None,
    endpoint_url: str | None = None,
    vendor_region: str | None = None,
    exposure: str | None = None,
    status: str | None = None,
    rpm_limit: int | None = None,
    tpm_limit: int | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **endpoint_id** (*str*) -

    **[REQUIRED]**

    モデルエンドポイントの識別子。
- **upstream_model** (*str | None*) -

    上流モデルの識別子。
- **credential_id** (*str | None*) -

    モデル認証情報の識別子。
- **endpoint_url** (*str | None*) -

    上流プロバイダーのエンドポイントの URL。
- **vendor_region** (*str | None*) -

    プロバイダー側のリージョン（例：`us-east-1`）。
- **exposure** (*str | None*) -

    モデルエンドポイントに適用する公開モード。
- **status** (*str | None*) -

    モデルエンドポイントに設定するステータス。
- **rpm_limit** (*int | None*) -

    モデルエンドポイントの 1 分あたりの最大リクエスト数。
- **tpm_limit** (*int | None*) -

    モデルエンドポイントの 1 分あたりの最大トークン数。
- **project_id** (*str | None*) -

    Zilliz Cloud プロジェクトの識別子。
- **region_id** (*str | None*) -

    `aws-us-west-2` などのクラウドリージョン識別子。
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

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.models.endpoints.update(
        endpoint_id="ep-xxxxxxxx",
        exposure="PRIVATE",
        status="ACTIVE",
    )
```
