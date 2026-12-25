---
title: "update_model_endpoint() | Cloud"
slug: /cloud-sdk/services/models/gateway/update_model_endpoint
sidebar_label: "update_model_endpoint()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "プロジェクトとリージョンにスコープされたモデルエンドポイントを変更します (PATCH /v2/models/endpoints/\\{endpointId\\})。 | Cloud"
sidebar_position: 416
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# update_model_endpoint()

プロジェクトとリージョンにスコープされたモデルエンドポイントを変更します (PATCH /v2/models/endpoints/\{endpointId\})。

## Request syntax\{#request-syntax}

```python
update_model_endpoint(
    endpoint_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    upstream_model: str | None = None,
    credential_id: str | None = None,
    endpoint_url: str | None = None,
    vendor_region: str | None = None,
    exposure: str | None = None,
    status: str | None = None,
    rpm_limit: int | None = None,
    tpm_limit: int | None = None,
    tags: list[str] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `PATCH /v2/models/endpoints/{endpointId}`

**PARAMETERS:**

- **endpoint_id** (*str*) -

    **[REQUIRED]**

    更新するモデルエンドポイントの ID。
- **project_id** (*str | None*) -

    Zilliz Cloud プロジェクトの識別子。
- **region_id** (*str | None*) -

    エンドポイントのクラウドリージョン識別子（例：`aws-us-west-2`）。
- **upstream_model** (*str | None*) -

    アップストリームモデルの識別子。
- **credential_id** (*str | None*) -

    モデル認証情報の識別子。
- **endpoint_url** (*str | None*) -

    アップストリームプロバイダーのエンドポイント URL。
- **vendor_region** (*str | None*) -

    プロバイダーのリージョン（例: `us-east-1`）。
- **exposure** (*str | None*) -

    エンドポイントに設定された公開モード。
- **status** (*str | None*) -

    モデルエンドポイントに割り当てられたステータス。
- **rpm_limit** (*int | None*) -

    モデルエンドポイントに許可される1分あたりの最大リクエスト数。
- **tpm_limit** (*int | None*) -

    モデルエンドポイントに適用される、1分あたりのトークン数での上限。
- **tags** (*list[str] | None*) -

    エンドポイントに関連付けるタグ。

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
    result = client.models.gateway.update_model_endpoint(
        endpoint_id="ep-xxxxxxxx",
        exposure="PRIVATE",
        status="ACTIVE",
    )
```
