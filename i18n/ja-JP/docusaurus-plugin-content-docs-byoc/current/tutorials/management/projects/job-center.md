---
title: "プロジェクトジョブの管理 | BYOC"
slug: /job-center
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud は、同じプロジェクト内のすべての履歴データタスクと非同期データタスクを統合する直感的な Jobs ページを提供します。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-job-center
sidebar_label: "プロジェクトジョブ"
sidebar_position: 2
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/job-center/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# プロジェクトジョブの管理

Zilliz Cloud は、同じプロジェクト内のすべての履歴データタスクと非同期データタスクを統合する直感的な Jobs ページを提供します。

## プロジェクトジョブの表示\{#view-project-jobs}

プロジェクトを選択します。左側のナビゲーションペインで **Jobs** を選択します。表示されたページには、実行中または実行済みのすべての非同期ジョブの一覧が表示されます。

表示されるジョブ情報は以下の通りです。

- タイプと説明: ジョブの目的と情報です。このページにはいくつかの種類のジョブがあります。



    <table>
       <tr>
         <th><p><strong>タイプ</strong></p></th>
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
         <td><p>データをクラスターに移行します。</p><ul><li><p>Zilliz Cloud のクロスクラスター移行:</p><ul><li><p>同じ組織内でのクロスクラスター移行</p></li><li><p>組織をまたぐクラスター間の移行</p></li></ul></li></ul></td>
       </tr>
       <tr>
         <td><p><a href="./zilliz-import-prompts">インポート</a></p></td>
         <td><p>データをコレクションにインポートします。</p></td>
       </tr>
       <tr>
         <td><p><a href="./manage-collections-console#create-a-collection">コレクションの複製</a></p></td>
         <td><p>スキーマとデータの両方を含むコレクションの完全なコピーを作成します。</p></td>
       </tr>
       <tr>
         <td><p><a href="./manage-collections-console#create-a-collection">サンプルコレクションの作成</a></p></td>
         <td><p>サンプルデータセットが読み込まれたコレクションを作成します。</p></td>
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


- ステータス: ジョブのステータスです。Successful、In Progress、Pending、Failed、Canceled のいずれかになります。

- ID: データジョブの ID です。データジョブに問題が発生した場合は、[サポートチケットを作成](http://support.zilliz.com) し、関連するジョブ ID を提供してください。

- 開始時間と終了時間

- 作成者: データジョブを開始したユーザーです。

## ジョブの詳細の表示\{#view-job-details}

ジョブの詳細を表示するには、**Actions** 列の **...** をクリックし、**View Details** を選択します。または、[Describe Job](/reference/restful/describe-job-v2) API を使用して、プログラムで詳細を取得できます。

![view_job_details](https://zdoc-images.s3.us-west-2.amazonaws.com/viewjobdetails.png "view_job_details")

## ジョブのキャンセル\{#cancel-job}

現在、**Pending** または **In Progress** 状態の次の種類のジョブのみをキャンセルできます:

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

## 失敗したジョブの再試行\{#retry-failed-job}

<Admonition type="info" title="Notes">

現在、失敗したインポートジョブのみを再試行できます。

失敗したジョブを再試行するには、**Organization Owner** または **Project Admin** である必要があります。

</Admonition>

失敗したインポートジョブについては、ステータスの横にある情報アイコンをクリックし、理由を確認して、このジョブが失敗した理由を把握できます。

インポートに失敗したファイルを調整した場合は、ジョブを再試行できます。

![retry_failed_job](https://zdoc-images.s3.us-west-2.amazonaws.com/retryfailedjob.png "retry_failed_job")

<Procedures>

1. 左側のナビゲーションペインで **Jobs** をクリックします。

1. **Retry** ボタンをクリックします。

</Procedures>
