---
title: "エンドポイント経由で Milvus から Zilliz Cloud に移行する | Cloud"
slug: /via-endpoint
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud は、インフラストラクチャを自ら管理する必要なく Milvus ベクトルデータベースを利用したいユーザー向けに、フルマネージドのクラウドホスト型ソリューションとして Milvus を提供しています。このトピックでは、データベースエンドポイント経由で Milvus から移行する方法について説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-via-endpoint
sidebar_label: "エンドポイント経由"
sidebar_position: 1
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/via-endpoint/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# エンドポイント経由で Milvus から Zilliz Cloud に移行する

Zilliz Cloud は、インフラストラクチャを自ら管理する必要なく Milvus ベクトルデータベースを利用したいユーザー向けに、フルマネージドのクラウドホスト型ソリューションとして [Milvus](https://milvus.io/) を提供しています。このトピックでは、データベースエンドポイント経由で Milvus から移行する方法について説明します。

## 事前準備\{#prerequisites}

Milvus から Zilliz Cloud への移行を開始する前に、以下の要件を満たしていることを確認してください。

### Milvus の要件\{#milvus-requirements}

| 要件 | 詳細 |
| --- | --- |
| バージョン互換性 | Milvus 2.3.6 以降 |
| ネットワークアクセス | ソース Milvus インスタンスは、パブリックインターネットからアクセスできる必要があります。 |
| 認証情報 | 認証が有効な場合のユーザー名とパスワード（[Authenticate User Access](https://milvus.io/docs/authenticate.md?tab=docker#Authenticate-User-Access) を参照） |

### Zilliz Cloud の要件\{#zilliz-cloud-requirements}

| 要件 | 詳細 |
| --- | --- |
| ユーザーロール | Organization Owner または Project Admin |
| クラスター容量 | 十分なストレージとコンピューティングリソース（CU サイズを見積もるには [CU 計算ツール](https://zilliz.com/pricing#calculator) を使用） |
| ネットワークアクセス | ネットワーク制限を使用している場合は、[Zilliz Cloud の IP アドレス](./zilliz-cloud-ips) を許可リストに追加します。 |

## はじめに\{#getting-started}

次のデモでは、エンドポイント経由で Milvus からの移行を開始する方法を説明します。

<Supademo id="cmbkiuxw98p13sn1rc65tt6b0" title=""  />

<Procedures>

1. 左側のナビゲーションペインで **Migrations** をクリックします。

1. **Milvus** カードの **Endpoint** をクリックします。

1. Milvus の **クラスター Endpoint** と、この Milvus クラスターの**ユーザー名とパスワード**を入力します。

1. **Test Connection & Continue** をクリックします。

1. チェックに合格したら、**Continue to Migrate** をクリックします。

1. 移行するソースデータベースを選択します。

1. データの移行先となるターゲットクラスターを選択します。

1. **Next** をクリックします。

1. フィールドのマッピングを確認するソースコレクションを選択します。

1. 必要に応じて、ダイナミックフィールド、ファンクション、全文検索、シャード数の設定を調整できます。

1. **Migrate** をクリックします。

</Procedures>

<Admonition type="info" title="Notes">

- ソースコレクションで全文検索がすでに有効になっている場合、移行後も Zilliz Cloud はその Function 設定をターゲットコレクションに保持します。この継承された設定は変更できません。

- 移行中に、他の VARCHAR フィールドに対して全文検索を有効にすることもできます。詳細は、[全文検索](./full-text-search) を参照してください。

</Admonition>

### インデックス設定\{#index-settings}

最終確認ステップで、**インデックス settings** を使用して、この移行ジョブがターゲットコレクションのインデックスをどのように処理するかを選択します。

- **Create インデックス after migration** はデフォルトで有効になっています。既存の移行ルールに従ってインデックスを自動的に作成するには、この設定をオンのままにします。

- インデックス作成をスキップして後でインデックスを構築するには、この設定をオフにします。たとえば、計画メンテナンス時間帯に構築する場合などです。

<Admonition type="info" title="Note">

Create インデックス after migration をオフにすると、移行ジョブではベクトルインデックスもスカラーインデックスも作成されません。移行されたコレクションは Unloaded のままとなり、インデックスを手動で作成してコレクションをロードするまで、検索やクエリを実行できません。

</Admonition>

**Migrate** をクリックする前に、確認情報でインデックス設定を確認してください。

## 移行プロセスを監視する\{#monitor-the-migration-process}

**Migrate** をクリックすると、移行ジョブが生成されます。[Jobs](/docs/job-center) ページで移行の進行状況を確認できます。ジョブのステータスが **In Progress** から **Successful** に切り替わると、移行は完了します。

インデックス作成をスキップした場合、移行が成功した後、ジョブの詳細には **Indexes skipped** と表示されます。インデックスを作成してコレクションをロードするには、[移行後のステップ](./via-endpoint#post-migration) に従ってください。

![RGsvb7oFpo7uzbxjSSFc6owNn0c](https://zdoc-images.s3.us-west-2.amazonaws.com/rgsvb7ofpo7uzbxjssfc6ownn0c.png "RGsvb7oFpo7uzbxjSSFc6owNn0c")

## 移行後\{#post-migration}

移行ジョブが正常に完了したら、検索とクエリに備えてターゲットコレクションを準備します。

- **自動インデックス作成が有効な場合**: 移行ジョブは、既存の Milvus 移行ルールに従って [AUTOINDEX](./autoindex-explained) を作成します。ジョブの詳細でインデックス作成が成功したことを確認してください。

- **インデックス作成をスキップした場合:** 移行ジョブはベクトルインデックスもスカラーインデックスも作成しません。すべてのベクトルフィールドにインデックスを手動で作成し、ワークロードの必要に応じてスカラーインデックスを作成します。REST API の例については、[Create Index (V2)](/reference/restful/create-index-v2) を参照してください。

- **手動でのロードが必要:** インデックス作成が完了したら、各コレクションを手動でロードし、検索やクエリを実行する前に、ロードが完了するまで待ちます。インデックスの作成が自動か手動かにかかわらず、このステップは必要です。[Load & Release](./load-release-collections) を参照してください。

<Admonition type="info" title="Notes">

コレクションがロードされたら、ターゲットクラスター内のコレクション数とエンティティ数がデータソースと一致することを確認します。不一致が見つかった場合は、エンティティが欠落しているコレクションを削除し、それらを再移行します。

</Admonition>

## 移行ジョブをキャンセルする\{#cancel-migration-job}

移行プロセスで問題が発生した場合は、次の手順でトラブルシューティングを行い、移行を再開できます。

<Procedures>

1. [Jobs](/docs/job-center) ページで、失敗した移行ジョブを特定し、キャンセルします。

1. エラーログにアクセスするには、**Actions** 列の **View Details** をクリックします。

</Procedures>
