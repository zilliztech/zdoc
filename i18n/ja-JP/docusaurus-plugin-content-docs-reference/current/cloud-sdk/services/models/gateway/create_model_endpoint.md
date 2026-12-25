---
title: "create_model_endpoint() | Cloud"
slug: /cloud-sdk/services/models/gateway/create_model_endpoint
sidebar_label: "create_model_endpoint()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "`POST /v2/models/endpoints` を使用して、`OWN_KEY` または `OWN_MODEL` モードでプロジェクトおよびリージョンのモデルエンドポイントを作成します。 | Cloud"
sidebar_position: 405
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_model_endpoint()

`POST /v2/models/endpoints` を使用して、`OWN_KEY` または `OWN_MODEL` モードでプロジェクトおよびリージョンのモデルエンドポイントを作成します。

## Request syntax\{#request-syntax}

```python
create_model_endpoint(
    project_id: str | None = None,
    region_id: str | None = None,
    model_name: str | None = None,
    mode: str | None = None,
    capability: str | None = None,
    provider: str | None = None,
    upstream_model: str | None = None,
    credential_id: str | None = None,
    endpoint_url: str | None = None,
    vendor_region: str | None = None,
    exposure: str | None = None,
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

**RESTFUL API:** RESTful API operation: `POST /v2/models/endpoints`

**PARAMETERS:**

- **project_id** (*str | None*) -

    エンドポイントを所有する Zilliz Cloud プロジェクトの識別子。
- **region_id** (*str | None*) -

    新しいエンドポイントのクラウドリージョン識別子（例：`aws-us-west-2`）。
- **model_name** (*str | None*) -

    モデルエンドポイントに割り当てる名前。
- **mode** (*str | None*) -

    モデルエンドポイントの作成モード：`OWN_KEY`、`ZILLIZ_PROXY`、`OWN_MODEL`、または `ZILLIZ_HOSTED`。
- **capability** (*str | None*) -

    モデルエンドポイントの機能：`EMBEDDING`、`RERANK`、または `LLM`。
- **provider** (*str | None*) -

    モデルを提供するプロバイダーの識別子。
- **upstream_model** (*str | None*) -

    プロバイダー側のモデル識別子。
- **credential_id** (*str | None*) -

    エンドポイントに関連付けられたモデル認証情報の識別子。
- **endpoint_url** (*str | None*) -

    上流プロバイダーエンドポイントの URL。
- **vendor_region** (*str | None*) -

    プロバイダー側のリージョン（例：`us-east-1`）。
- **exposure** (*str | None*) -

    モデルエンドポイントに設定された公開モード。
- **rpm_limit** (*int | None*) -

    モデルエンドポイントのリクエストレート上限（1分あたりのリクエスト数）。
- **tpm_limit** (*int | None*) -

    モデルエンドポイントのトークンレート上限（1分あたりのトークン数）。
- **tags** (*list[str] | None*) -

    モデルエンドポイントに関連付けるタグ。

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
    result = client.models.gateway.create_model_endpoint(
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
        region_id="aws-us-west-2",
        model_name="my-embedding-endpoint",
        mode="OWN_KEY",
        capability="EMBEDDING",
        provider="openai",
        upstream_model="text-embedding-3-small",
        credential_id="cred-xxxxxxxx",
    )
```
