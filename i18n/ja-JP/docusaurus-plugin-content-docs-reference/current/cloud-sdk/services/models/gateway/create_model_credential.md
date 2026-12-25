---
title: "create_model_credential() | Cloud"
slug: /cloud-sdk/services/models/gateway/create_model_credential
sidebar_label: "create_model_credential()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "`POST /v2/models/credentials` を使用して、プロジェクトとリージョンにスコープされたモデル認証情報を作成します。 | Cloud"
sidebar_position: 404
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_model_credential()

`POST /v2/models/credentials` を使用して、プロジェクトとリージョンにスコープされたモデル認証情報を作成します。

## Request syntax\{#request-syntax}

```python
create_model_credential(
    project_id: str | None = None,
    region_id: str | None = None,
    name: str | None = None,
    provider: str | None = None,
    auth_type: str | None = None,
    auth_config: Mapping[str, Any] | None = None,
    api_key: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `POST /v2/models/credentials`

**PARAMETERS:**

- **project_id** (*str | None*) -

    モデル認証情報のスコープを定義する Zilliz Cloud プロジェクトの識別子。
- **region_id** (*str | None*) -

    認証情報が作成されるクラウドリージョン（`aws-us-west-2` など）の識別子。
- **name** (*str | None*) -

    モデル認証情報の表示名。
- **provider** (*str | None*) -

    認証情報のモデルプロバイダーの識別子。
- **auth_type** (*str | None*) -

    モデルプロバイダーの認証情報に使用される認証の種類。
- **auth_config** (*Mapping[str, Any] | None*) -

    モデルプロバイダー固有の認証設定。
- **api_key** (*str | None*) -

    認証情報の認証に使用されるモデルプロバイダーの API キー。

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
    result = client.models.gateway.create_model_credential(
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
        region_id="aws-us-west-2",
        name="my-openai-credential",
        provider="openai",
        auth_type="API_KEY",
        api_key="YOUR_PROVIDER_API_KEY",
    )
```
