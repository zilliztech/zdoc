---
title: "プロジェクトジョブの管理 | Cloud"
slug: /job-center
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud には、同じプロジェクト内の過去のデータタスクと非同期データタスクをすべて統合する直感的な Jobs ページがあります。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-job-center
sidebar_label: "プロジェクトジョブ"
sidebar_position: 64
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/job-center/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# プロジェクトジョブの管理

Zilliz Cloud には、同じプロジェクト内の過去のデータタスクと非同期データタスクをすべて統合する直感的な Jobs ページがあります。

## プロジェクトジョブを表示する\{#view-project-jobs}

プロジェクトを選択します。左側のナビゲーションペインで **Jobs** を選択します。表示されたページには、実行中または実行済みのすべての非同期ジョブの一覧が表示されます。

以下のジョブ情報が表示されます。

- 種類と説明: ジョブの目的と情報です。このページには、特定の種類のジョブがあります。


    <table>
       <tr>
         <th><p><strong>種類</strong></p></th>
         <th><p><strong>説明</strong></p></th>
       </tr>
       <tr>
         <td rowspan="3"><p><a href="./create-backup">バックアップ</a></p></td>
         <td><p>クラスターのバックアップファイルを作成します。</p></td>
       </tr>
       <tr>
         <td><p>コレクションまたは指定したコレクションのバックアップファイルを作成します。</p></td>
       </tr>
       <tr>
         <td><p>バックアップを指定したクラウドリージョンにコピーします。</p></td>
       </tr>
       <tr>
         <td rowspan="2"><p><a href="./restore-from-backup-files">復元</a></p></td>
         <td><p>バックアップファイルからクラスターを復元します。</p></td>
       </tr>
       <tr>
         <td><p>バックアップファイルからコレクションまたは複数のコレクションを復元します。</p></td>
       </tr>
       <tr>
         <td><p><a href="/docs/export-backup-files">バックアップファイルのエクスポート</a></p></td>
         <td><p>バックアップファイルを指定したオブジェクトストレージサービスにエクスポートします。</p></td>
       </tr>
       <tr>
         <td><p><a href="./zilliz-migration-prompts">移行</a></p></td>
         <td><p>クラスターにデータを移行します。</p><ul><li><p>外部データ移行:</p><ul><li><p>Milvus から</p></li><li><p>Pinecone から</p></li><li><p>Qdrant から</p></li><li><p>Elasticsearch から</p></li><li><p>OpenSearch から</p></li><li><p>PostgreSQL から</p></li><li><p>Tencent Cloud VectorDB から</p></li></ul></li><li><p>Zilliz Cloud のクロスクラスター移行:</p><ul><li><p>同じ組織内でのクロスクラスター移行</p></li><li><p>組織をまたぐクラスター間の移行</p></li></ul></li></ul></td>
       </tr>
       <tr>
         <td><p><a href="./zilliz-import-prompts">インポート</a></p></td>
         <td><p>コレクションにデータをインポートします。</p></td>
       </tr>
       <tr>
         <td><p><a href="./manage-collections-console#create-a-collection">コレクションの複製</a></p></td>
         <td><p>スキーマとデータの両方を含む、コレクションの完全なコピーを作成します。</p></td>
       </tr>
       <tr>
         <td><p><a href="./manage-collections-console#create-a-collection">サンプルコレクションの作成</a></p></td>
         <td><p>サンプルデータセットをロードしたコレクションを作成します。</p></td>
       </tr>
       <tr>
         <td><p><a href="./manage-cluster#suspend">クラスターの一時停止</a></p></td>
         <td><p>クラスターを手動で一時停止します。</p></td>
       </tr>
       <tr>
         <td><p><a href="./manage-cluster#resume">クラスターの再開</a></p></td>
         <td><p>クラスターを手動で再開します。</p></td>
       </tr>
       <tr>
         <td><p><a href="./plan-cluster-scaling">Query CU のスケール</a></p></td>
         <td><p>クラスターの Query CU 数を増減します。</p></td>
       </tr>
       <tr>
         <td><p><a href="./plan-cluster-scaling">レプリカのスケール</a></p></td>
         <td><p>クラスターのレプリカ数を増減します。</p></td>
       </tr>
    </table>



- ステータス: ジョブのステータスで、Successful、In Progress、Pending、Failed、Canceled のいずれかです。

- ID: データジョブの ID です。データジョブで問題が発生した場合は、[サポートチケットを作成](http://support.zilliz.com) し、関連するジョブ ID を提供してください。

- 開始時刻と終了時刻

- 作成者: データジョブを開始したユーザーです。

## ジョブの詳細を表示する\{#view-job-details}

ジョブの詳細を表示するには、**Actions** 列の **...** をクリックし、**View Details** を選択します。または、[Describe Job](/reference/restful/describe-job-v2) API を使用して、プログラムから詳細を取得できます。

![view_job_details](https://zdoc-images.s3.us-west-2.amazonaws.com/viewjobdetails.png "view_job_details")

## ジョブをキャンセルする\{#cancel-job}

現在、キャンセルできるのは、**Pending** または **In Progress** 状態にある次の種類のジョブのみです。

- バックアップ作成ジョブ（他のクラウドリージョンへのバックアップのコピーを除く）

- 移行ジョブ（ゼロダウンタイム移行を除く）

- バックアップファイルのエクスポートジョブ

<Admonition type="info" title="Notes">

ジョブをキャンセルするには、**Organization Owner** または **Project Admin** である必要があります。

</Admonition>

![cancel_job](https://zdoc-images.s3.us-west-2.amazonaws.com/canceljob.png "cancel_job")

<Procedures>

1. 左側のナビゲーションペインで **Jobs** をクリックします。

1. **Actions** 列の **...** をクリックします。

1. **Cancel** をクリックします。

</Procedures>

## 失敗したジョブを再試行する\{#retry-failed-job}

<Admonition type="info" title="Notes">

現在、再試行できるのは、失敗したインポートジョブのみです。

失敗したジョブを再試行するには、**Organization Owner** または **Project Admin** である必要があります。

</Admonition>

インポートに失敗したジョブでは、ステータスの横にある情報アイコンをクリックし、理由を確認して、このジョブが失敗した原因を把握できます。

インポートに失敗したファイルに修正を加えた場合は、ジョブを再試行できます。

![retry_failed_job](https://zdoc-images.s3.us-west-2.amazonaws.com/retryfailedjob.png "retry_failed_job")

<Procedures>

1. 左側のナビゲーションペインで **Jobs** をクリックします。

1. **Retry** ボタンをクリックします。

</Procedures>
