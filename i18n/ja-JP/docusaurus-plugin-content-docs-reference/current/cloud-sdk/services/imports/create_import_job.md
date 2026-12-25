---
title: "create_import_job() | Cloud"
slug: /cloud-sdk/services/imports/create_import_job
sidebar_label: "create_import_job()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "`/v2/vectordb/jobs/import/create` に `POST` リクエストを送信して、インポートジョブを作成します。 | Cloud"
sidebar_position: 117
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_import_job()

`/v2/vectordb/jobs/import/create` に `POST` リクエストを送信して、インポートジョブを作成します。

## Request syntax\{#request-syntax}

```python
create_import_job(
    idempotency_key: str | None = None,
    cluster_id: str | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    db_name: str | None = None,
    collection_name: str | None = None,
    partition_name: str | None = None,
    object_url: str | None = None,
    object_urls: list[list[str]] | None = None,
    access_key: str | None = None,
    secret_key: str | None = None,
    token: str | None = None,
    inner_call: bool | None = None,
    options: Mapping[str, Any] | None = None,
    stage_name: str | None = None,
    volume_name: str | None = None,
    data_paths: list[list[str]] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/vectordb/jobs/import/create`

**PARAMETERS:**

- **idempotency_key** (*str | None*) -

    リクエストを識別する冪等性キー。
- **cluster_id** (*str | None*) -

    インポートジョブのクラスタ識別子。
- **project_id** (*str | None*) -

    Zilliz Cloud プロジェクト識別子。
- **region_id** (*str | None*) -

    `aws-us-west-2` などのクラウドリージョン識別子。
- **db_name** (*str | None*) -

    インポートジョブのデータベース名。
- **collection_name** (*str | None*) -

    インポートジョブのコレクション名。
- **partition_name** (*str | None*) -

    パーティションを識別する名前。
- **object_url** (*str | None*) -

    インポートするオブジェクトの URL。
- **object_urls** (*list[list[str]] | None*) -

    インポートするオブジェクト URL のグループ（リストとして指定）。
- **access_key** (*str | None*) -

    ソースオブジェクトへのアクセスを認可するアクセスキー。
- **secret_key** (*str | None*) -

    ソースオブジェクトにアクセスするためのシークレットキー。
- **token** (*str | None*) -

    ソースオブジェクトにアクセスするためのセッショントークン。
- **inner_call** (*bool | None*) -

    リクエストが内部サービス呼び出しであるかどうかを示します。
- **options** (*Mapping[str, Any] | None*) -

    インポートの追加オプション。
- **stage_name** (*str | None*) -

    インポートに使用されるステージの名前。
- **volume_name** (*str | None*) -

    インポートに使用されるボリュームの名前。
- **data_paths** (*list[list[str]] | None*) -

    ステージまたはボリュームからインポートするデータファイルのパス。リストのリストとして指定します。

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
    result = client.imports.create_import_job()
```
