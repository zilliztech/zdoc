---
title: "iter_ray_clusters() | Cloud"
slug: /cloud-sdk/services/notebooks/iter_ray_clusters
sidebar_label: "iter_ray_clusters()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "`list_ray_clusters` のすべてのページを順に処理し、各項目を yield します。 | Cloud"
sidebar_position: 226
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_ray_clusters()

`list_ray_clusters` のすべてのページを順に処理し、各項目を yield します。

## Request syntax\{#request-syntax}

```python
iter_ray_clusters(
    project_id: str | None = None,
    region_id: str | None = None,
    states: str | None = None,
    owner_type: str | None = None,
    notebook_id: str | None = None,
    search: str | None = None,
    submitted_by_me: bool | None = None,
    requested_after: str | None = None,
    requested_before: str | None = None,
    after_id: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    max_pages: int = 1000,
    timeout: float | tuple[float, float] | None = None,
) -> Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **project_id** (*str | None*) -

    Zilliz Cloud プロジェクトの識別子。
- **region_id** (*str | None*) -

    クラウドリージョンの識別子（例：`aws-us-west-2`）。
- **states** (*str | None*) -

    カンマ区切りのリストとして指定するライフサイクル状態（例：`RUNNING,SUCCEEDED`）。
- **owner_type** (*str | None*) -

    結果をオーナータイプ `NOTEBOOK` または `PRINCIPAL` に限定します。
- **notebook_id** (*str | None*) -

    Notebook の識別子。
- **search** (*str | None*) -

    大文字と小文字を区別しない検索として適用されるキーワードフィルター。
- **submitted_by_me** (*bool | None*) -

    結果を現在のユーザーが送信したリソースに限定します。
- **requested_after** (*str | None*) -

    リクエストタイムスタンプの下限（ISO 8601 UTC）。
- **requested_before** (*str | None*) -

    リクエストタイムスタンプの上限（ISO 8601 UTCで表記）。
- **after_id** (*int | None*) -

    前のページ用の不透明カーソル（`nextAfterId`）。`page` と併用できません。
- **limit** (*int | None*) -

    返されるアイテム数の上限を設定します。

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

*Iterator[dict[str, Any]]*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    for item in client.notebooks.iter_ray_clusters(limit=10):
        print(item)
```
