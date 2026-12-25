---
title: "discover() | Cloud"
slug: /cloud-sdk/services/models/discover
sidebar_label: "discover()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "保存済みの認証情報または接続先から、呼び出し可能な上流モデルを検索します（`POST /v2/models/discover`）。 | Cloud"
sidebar_position: 385
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# discover()

保存済みの認証情報または接続先から、呼び出し可能な上流モデルを検索します（`POST /v2/models/discover`）。

## Request syntax\{#request-syntax}

```python
discover(
    provider: str,
    mode: str | None = None,
    credential_id: str | None = None,
    auth_type: str | None = None,
    auth_config: Mapping[str, Any] | None = None,
    api_key: str | None = None,
    endpoint_url: str | None = None,
    vendor_region: str | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **provider** (*str*) -

    **[REQUIRED]**

    呼び出し可能な上流モデルを検出する対象のモデルプロバイダーの識別子。
- **mode** (*str | None*) -

    モデルエンドポイントに使用するモード：`OWN_KEY`、`ZILLIZ_PROXY`、`OWN_MODEL`、または `ZILLIZ_HOSTED`。
- **credential_id** (*str | None*) -

    保存済みモデル認証情報の識別子。
- **auth_type** (*str | None*) -

    プロバイダー認証情報に関連付けられた認証方法。
- **auth_config** (*Mapping[str, Any] | None*) -

    選択したプロバイダー固有の認証設定。
- **api_key** (*str | None*) -

    モデルプロバイダーとの認証に使用する API キー。
- **endpoint_url** (*str | None*) -

    上流プロバイダーに属するエンドポイント URL。
- **vendor_region** (*str | None*) -

    プロバイダーのリージョン識別子（例: `us-east-1`）。
- **project_id** (*str | None*) -

    Zilliz Cloud のプロジェクト識別子。
- **region_id** (*str | None*) -

    クラウドリージョン識別子（例: `aws-us-west-2`）。
- **kwargs** -

    基盤となるクライアントまたは操作にそのまま渡される追加のキーワード引数。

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
    result = client.models.discover(provider="openai")
```
