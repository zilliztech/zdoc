---
title: "エンドポイント経由で Milvus から Zilliz Cloud に移行する | Cloud"
slug: /via-endpoint
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud は、インフラストラクチャを自身で管理する必要なく Milvus ベクトルデータベースを使用したいユーザー向けに、Milvus をフルマネージドのクラウドホスト型ソリューションとして提供しています。このトピックでは、データベースのエンドポイント経由で Milvus から移行する方法について説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-via-endpoint
sidebar_label: "エンドポイント経由"
sidebar_position: 17
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/via-endpoint/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# エンドポイント経由で Milvus から Zilliz Cloud に移行する

Zilliz Cloud は、インフラストラクチャを自身で管理する必要なく Milvus ベクトルデータベースを使用したいユーザー向けに、[Milvus](https://milvus.io/) をフルマネージドのクラウドホスト型ソリューションとして提供しています。このトピックでは、データベースのエンドポイント経由で Milvus から移行する方法について説明します。

## 事前準備\{#prerequisites}

Milvus から Zilliz Cloud への移行を開始する前に、以下の要件を満たしていることを確認してください。

### Milvus の要件\{#milvus-requirements}

| 要件 | 詳細 |
| --- | --- |
| バージョン互換性 | Milvus 2.3.6 以降 |
| ネットワークアクセス | ソース Milvus インスタンスにパブリックインターネットからアクセスできる必要があります。 |
| 認証情報 | 認証が有効になっている場合は、ユーザー名とパスワードが必要です（[Authenticate User Access](https://milvus.io/docs/authenticate.md?tab=docker#Authenticate-User-Access) を参照してください）。 |

### Zilliz Cloud の要件\{#zilliz-cloud-requirements}

| 要件 | 詳細 |
| --- | --- |
| ユーザーロール | Organization Owner または Project Admin |
| クラスター容量 | 十分なストレージリソースとコンピュートリソース（CU サイズを見積もるには、[CU 計算ツール](https://zilliz.com/pricing#calculator) を使用してください） |
| ネットワークアクセス | ネットワーク制限を使用している場合は、[Zilliz Cloud の IP アドレス](./zilliz-cloud-ips) を許可リストに追加してください。 |

## はじめに\{#getting-started}

次のデモでは、エンドポイント経由で Milvus からの移行を開始する方法を説明します。

<Supademo id="cmbkiuxw98p13sn1rc65tt6b0" title=""  />

<Procedures>

1. 左側のナビゲーションペインで **Migrations** をクリックします。

1. **Milvus** カードで **Endpoint** をクリックします。

1. Milvus の **クラスター Endpoint** と、この Milvus クラスターの **username and password** を入力します。

1. **Test Connection & Continue** をクリックします。

1. チェックに合格したら、**Continue to Migrate** をクリックします。

1. 移行するソースデータベースを選択します。

1. データの移行先となるターゲットクラスターを選択します。

1. **Next** をクリックします。

1. ソースコレクションを選択して、フィールドマッピングを確認します。

1. 必要に応じて、動的フィールド、関数、全文検索、シャード数の設定を調整できます。

1. **Migrate** をクリックします。

</Procedures>

<Admonition type="info" title="Notes">

- ソースコレクションですでに全文検索が有効になっている場合、移行後も Zilliz Cloud はその Function 設定をターゲットコレクションに保持します。この継承された設定は変更できません。

- 移行時に、他の VARCHAR フィールドに対して全文検索を有効にすることもできます。詳細については、[Full Text Search](./full-text-search) を参照してください。

</Admonition>

### インデックス設定\{#index-settings}

最終確認ステップで、**インデックス settings** を使用して、この移行ジョブでターゲットコレクションのインデックスを処理する方法を選択します。

- **Create インデックス after migration** はデフォルトで有効になっています。既存の移行ルールに従ってインデックスを自動的に作成するには、この設定をオンのままにします。

- インデックスの作成をスキップし、後で（たとえば、計画メンテナンスウィンドウ中に）インデックスを構築するには、この設定をオフにします。

<Admonition type="info" title="Note">

Create インデックス after migration をオフにすると、移行ジョブによってベクトルインデックスまたはスカラーインデックスは作成されません。移行されたコレクションは Unloaded のままで、手動でインデックスを作成してコレクションをロードするまで、検索やクエリを実行できません。

</Admonition>

**Migrate** をクリックする前に、確認情報でインデックス設定を確認してください。

## 移行プロセスの監視\{#monitor-the-migration-process}

**Migrate** をクリックすると、移行ジョブが生成されます。[Jobs](/docs/job-center) ページで移行の進行状況を確認できます。ジョブのステータスが **In Progress** から **Successful** に切り替わると、移行は完了します。

インデックスの作成をスキップした場合、移行の成功後、ジョブの詳細に **Indexes skipped** と表示されます。インデックスを作成してコレクションをロードするには、[移行後の手順](./via-endpoint#post-migration) に従ってください。

![RGsvb7oFpo7uzbxjSSFc6owNn0c](https://zdoc-images.s3.us-west-2.amazonaws.com/rgsvb7ofpo7uzbxjssfc6ownn0c.png "RGsvb7oFpo7uzbxjSSFc6owNn0c")

## 移行後\{#post-migration}

移行ジョブが正常に完了したら、ターゲットコレクションを検索やクエリに使用できるように準備します。

- **インデックスの自動作成が有効:** 移行ジョブは、既存の Milvus 移行ルールに従って [AUTOINDEX](./autoindex-explained) を作成します。ジョブの詳細でインデックスの作成が成功したことを確認してください。

- **インデックスの作成をスキップ:** 移行ジョブはベクトルインデックスもスカラーインデックスも作成しません。すべてのベクトルフィールドに手動でインデックスを作成し、ワークロードの必要に応じてスカラーインデックスを作成します。REST API の例については、[Create Index (V2)](/reference/restful/create-index-v2) を参照してください。

- **手動でのロードが必要:** インデックスの作成が完了したら、各コレクションを手動でロードし、検索またはクエリを実行する前にロードが完了するまで待ちます。このステップは、インデックスが自動で作成されたか手動で作成されたかに関係なく必要です。詳細については、[Load & Release](./load-release-collections) を参照してください。

<Admonition type="info" title="Notes">

コレクションがロードされたら、ターゲットクラスター内のコレクション数とエンティティ数がデータソースと一致していることを確認してください。不一致が見つかった場合は、エンティティが欠落しているコレクションを削除し、それらを再度移行します。

</Admonition>

## 移行ジョブのキャンセル\{#cancel-migration-job}

移行プロセスで問題が発生した場合は、次の手順でトラブルシューティングを行い、移行を再開できます。

<Procedures>

1. [Jobs](/docs/job-center) ページで、失敗した移行ジョブを特定してキャンセルします。

1. **Actions** 列で **View Details** をクリックして、エラーログにアクセスします。

</Procedures>
