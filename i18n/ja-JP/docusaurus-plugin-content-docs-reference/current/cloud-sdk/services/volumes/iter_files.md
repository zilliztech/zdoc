---
title: "iter_files() | Cloud"
slug: /cloud-sdk/services/volumes/iter_files
sidebar_label: "iter_files()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "ボリューム内のファイルおよびディレクトリ項目をページ単位で走査します。必要に応じてサブディレクトリ内も再帰的に走査できます。 | Cloud"
sidebar_position: 485
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_files()

ボリューム内のファイルおよびディレクトリ項目をページ単位で走査します。必要に応じてサブディレクトリ内も再帰的に走査できます。

## Request syntax\{#request-syntax}

```python
iter_files(
    volume_name: str,
    prefix: str | None = None,
    recursive: bool = False,
    max_pages: int = 1000,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    timeout: float | tuple[float, float] | None = None,
) -> Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **volume_name** (*str*) -

    **[REQUIRED]**

    ファイルを一覧表示するボリュームの名前。
- **prefix** (*str | None*) -

    一覧を絞り込むために使用する相対ファイルパスまたはディレクトリプレフィックス。
- **recursive** (*bool*) -

    サブディレクトリを再帰的に処理するかどうか。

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
    for item in client.volumes.iter_files(
        volume_name="incoming",
        prefix="samples/",
        recursive=True,
    ):
        print(item)
```
