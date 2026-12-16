---
title: "Chroma から Zilliz Cloud へ移行する | Cloud"
slug: /migrate-from-chroma
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このトピックでは、Chroma から移行する際に Zilliz Cloud がデータ型マッピング、メタデータフィールドの変換、コレクションの命名ルールをどのように処理するかについて説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-migrate-from-chroma
sidebar_label: "Chroma"
sidebar_position: 126
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/migrate-from-chroma/source.md"

---

# Chroma から Zilliz Cloud へ移行する

このトピックでは、Chroma から移行する際に Zilliz Cloud がデータ型マッピング、メタデータフィールドの変換、コレクションの命名ルールをどのように処理するかについて説明します。

コンソールでの移行ワークフロー、インデックス設定、移行後の確認については、[外部移行の基本](./external-migration-basics) を参照してください。

## 事前準備\{#prerequisites}

### Chroma の要件\{#chroma-requirements}

| 要件 | 詳細 |
| --- | --- |
| デプロイ | Chroma Cloud、または Chroma REST API v2 を公開するセルフホスト型の Chroma サーバーです。 |
| ネットワークアクセス | ソースエンドポイントには、Zilliz Cloud の移行サービスから到達できる必要があります。ネットワーク制限がある場合は、[Zilliz Cloud の IP アドレス](./zilliz-cloud-ips) からのインバウンド接続を許可してください。ローカルの組み込みデータベースは、コンソールからの移行前に、到達可能な Chroma サーバーを介して公開する必要があります。 |
| 接続情報 | ソースエンドポイント、テナント、データベース、認証情報です。Chroma Cloud では、X Chroma Token 認証で API キーを使用します。接続情報は、Connect パネルから取得してください。セルフホスト型 Chroma は、認証なし、X Chroma Token、ベアラートークン、またはユーザー名とパスワードによる Basic 認証をサポートします。デフォルトのテナント名とデータベース名は、`default_tenant` と `default_database` です。 |
| データの可用性 | ソースコレクションには、データと埋め込みが含まれている必要があります。空のコレクションには使用可能なベクトル次元がないため、移行できません。 |
| データの整合性 | 移行中は、ソースコレクションに対する挿入、更新、削除を停止してください。ソースを読み取ってもスナップショットは作成されません。 |

### Zilliz Cloud の要件\{#zilliz-cloud-requirements}

| 要件 | 詳細 |
| --- | --- |
| ユーザーロール | Organization Owner または Project Admin です。 |
| ターゲット | ソースデータを格納するのに十分な容量を持つ既存のクラスターとデータベースです。 |
| コレクション名 | ターゲットデータベースでまだ使用されていないターゲットコレクション名を使用してください。マッピングを確認するときに、ターゲットコレクションの名前を変更できます。 |

## データ型マッピング\{#data-type-mapping}

各ソースコレクションはターゲットコレクションにマッピングされます。移行を開始する前に、以下のデフォルトのマッピングを確認してください。

| Chroma フィールド | Zilliz Cloud フィールド | 備考 |
| --- | --- | --- |
| `id` | `id`, VARCHAR primary key | デフォルトのマッピングで元の文字列 ID が保持されます。 |
| `embedding` | `embedding`, FLOAT_VECTOR | ベクトル値とソースの次元が保持されます。再埋め込みは不要です。 |
| `document` | `document`, nullable VARCHAR | ドキュメントのテキストが保持されます。デフォルトの最大長は 65,535 UTF-8 バイトです。 |
| `uri` | `uri`, nullable VARCHAR | URI 文字列が保持されます。デフォルトの最大長は 65,535 UTF-8 バイトです。URI で参照されるファイルはコピーされません。 |
| メタデータ | 動的フィールド | メタデータキーは、デフォルトで動的フィールドとして保存されます。選択したキーは固定フィールドに変換できます。 |

## メタデータフィールドの変換\{#metadata-field-conversion}

エンティティ間でキーが異なる場合は、メタデータを動的フィールドに保持します。明示的なフィールド名、型、または制約が必要な場合は、キーを固定フィールドに変換します。動的フィールドの詳細については、[動的フィールド](./enable-dynamic-field) を参照してください。

マッピングページでは、メタデータ値を次のターゲット型を使用して表します。

| メタデータ値 | マッピングに表示されるターゲット型 |
| --- | --- |
| 整数 | INT64 |
| 浮動小数点数 | DOUBLE |
| ブール値 | BOOL |
| 文字列 | VARCHAR |
| 配列 | JSON |

メタデータを固定フィールドに変換する場合は、ソースコレクション全体をカバーする型と制約を選択してください。欠損する可能性があるフィールドには、null 値を許可してください。文字列の長さ制限は文字数ではなく UTF-8 バイト数で測定されます。値の型が混在しているか変化するキーは、動的フィールドに保持してください。

## Chroma 固有の処理ルール\{#chroma-specific-handling-rules}

### コレクションの命名ルール\{#collection-naming-rules}

デフォルトでは、ターゲットコレクションはソース名を使用し、ハイフン（`-`）はアンダースコア（`_`）に置き換えられます。たとえば、`support-docs` は `support_docs` になります。

ジョブを送信する前に、各ターゲット名を確認してください。名前が Zilliz Cloud の命名要件を満たしていない場合、またはすでに使用されている場合は、コレクションの名前を変更してください。また、`support-docs` と `support_docs` のように、変換後に同じ名前になるソース名がないか確認してください。

### 埋め込みと距離メトリクス\{#embeddings-and-distance-metrics}

既存の埋め込みは再生成されずにコピーされます。Chroma の埋め込み関数は移行されません。アプリケーションは、同じモデルで埋め込みを生成し続ける必要があります。

対応する距離メトリクス名は次のとおりです。

| Chroma の距離空間 | Zilliz Cloud のメトリクスタイプ |
| --- | --- |
| `cosine` | `COSINE` |
| `l2` | `L2` |
| `ip` | `IP` |

ターゲットベクトルインデックスを構成するときは、対応するメトリクスを使用してください。この表はメトリクスの対応関係を示すものであり、ソースのインデックス構成が移行されることを意味するものではありません。
