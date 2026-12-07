---
title: "スイッチオーバーとフェイルオーバー | Cloud"
slug: /switchover-and-failover
sidebar_label: "スイッチオーバーとフェイルオーバー"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Zilliz Cloud グローバルクラスターでは、プライマリクラスターをホストするリージョンを変更する 2 つの操作をサポートしています | Cloud"
type: origin
token: D7F1wYcfVinn92kK0l5cTZDLnLf
sidebar_position: 4
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';


import Supademo from '@site/src/components/Supademo';

import Procedures from '@site/src/components/Procedures';

# スイッチオーバーとフェイルオーバー

<FeatureNote variant="plan" titleHref="/docs/select-zilliz-cloud-service-plans">

この機能は、Business Critical（SaaS）デプロイメントおよび BYOC デプロイメントでのみ利用できます。

</FeatureNote>

<FeatureNote variant="region" titleHref="/docs/cloud-providers-and-regions">

この機能は、サポート対象のすべての AWS リージョンで利用できます。また、リクエストに応じて Google Cloud の `us-central1` および `us-east4` リージョンでも利用できます。この機能は Microsoft Azure では利用できません。

</FeatureNote>

Zilliz Cloud のグローバルクラスターでは、プライマリクラスターをホストするリージョンを変更する 2 つの操作をサポートしています。

- **スイッチオーバー**: 同期されたセカンダリクラスターをプライマリに昇格させる、計画的なデータ損失ゼロの操作です。

- **フェイルオーバー**: プライマリリージョンで停止が発生した後に、セカンダリクラスターをプライマリに昇格させる緊急復旧操作です。

このページでは、各操作をいつ使用するか、操作を実行する方法、操作中および操作後にどのようなことが起こるかを説明します。

## 概要\{#overview}

### スイッチオーバーとフェイルオーバーの比較\{#switchover-vs-failover}

次の表は、2 つの操作を比較したものです。

<table>
   <tr>
     <th></th>
     <th><p><strong>スイッチオーバー</strong></p></th>
     <th><p><strong>フェイルオーバー</strong></p></th>
   </tr>
   <tr>
     <td><p><strong>使用する場合</strong></p></td>
     <td><p>計画的な操作：リージョンのローテーション、コンプライアンス要件、データレジデンシーの変更。</p></td>
     <td><p>プライマリリージョンでの計画外の停止または障害。</p></td>
   </tr>
   <tr>
     <td><p><strong>トリガー</strong></p></td>
     <td><p>すべてのプライマリクラスターとセカンダリクラスターが実行中の場合に手動で開始されます。</p></td>
     <td><p>プライマリクラスターが異常になった場合に、復旧操作として手動で開始されます。</p></td>
   </tr>
   <tr>
     <td><p><strong>データ損失（RPO）</strong></p></td>
     <td><p>0 — データ損失はありません。完全なデータ同期が完了した後にのみ昇格が行われます。</p></td>
     <td><p>フェイルオーバー時点の同期ラグと等しくなります。</p></td>
   </tr>
   <tr>
     <td><p><strong>ダウンタイム（RTO）</strong></p></td>
     <td><p>ほぼゼロです。グローバルエンドポイントが自動的に再ルーティングします。</p></td>
     <td><p>通常は数分程度です。</p></td>
   </tr>
   <tr>
     <td><p><strong>前提条件</strong></p></td>
     <td><ul><li><p>すべてのクラスターが RUNNING ステータスである必要があります。</p></li><li><p>同期ラグが 30 秒以下である必要があります。ラグがこのしきい値を超えると、スイッチオーバーは拒否されます。</p></li></ul></td>
     <td><ul><li><p>いつでもトリガーできます（高リスク操作）。</p></li><li><p>少なくとも 1 つのセカンダリクラスターに到達可能である必要があります。</p></li></ul></td>
   </tr>
   <tr>
     <td><p><strong>旧プライマリクラスターの処理</strong></p></td>
     <td><p>セカンダリクラスターに降格されます。</p></td>
     <td><p>破棄され、<a href="./use-recycle-bin">リサイクルビン</a> に移動されます。新しいセカンダリが自動的に作成されます。</p></td>
   </tr>
   <tr>
     <td><p><strong>アプリケーションの変更</strong></p></td>
     <td><p>グローバルエンドポイントを使用している場合は不要です。ルーティングは自動的に更新されます。詳細については、<a href="./connect-to-global-cluster">グローバルクラスターへの接続</a> を参照してください。</p></td>
     <td><p>グローバルエンドポイントを使用している場合は不要です。ルーティングは自動的に更新されます。詳細については、<a href="./connect-to-global-cluster">グローバルクラスターへの接続</a> を参照してください。</p></td>
   </tr>
</table>

### クラスターステータスの遷移\{#cluster-status-transitions}

次の図は、スイッチオーバー、フェイルオーバー、自動復旧の各操作中にクラスターステータスがどのように変化するかを示しています。

![JO4VwcCq5hlf7Qb6khwcmdDKnJf](https://zdoc-images.s3.us-west-2.amazonaws.com/JO4VwcCq5hlf7Qb6khwcmdDKnJf.png)

- **スイッチオーバー:**

    - スイッチオーバーでは、対象のセカンダリが現在のプライマリと同期している間、クラスターは **RUNNING** から **SWITCHING** に移行します。同期が完了すると、対象のセカンダリは新しいプライマリに昇格し、元のプライマリはセカンダリに降格されます。両方のクラスターは、新しい役割で **RUNNING** に戻ります。

    - タイムアウト期間内に同期が完了しない場合、スイッチオーバーはロールバックされます。両方のクラスターは、元の役割を保持したまま **RUNNING** に戻ります。

- **フェイルオーバー**:

    - 障害または停止によりプライマリクラスターが **ABNORMAL** ステータスになると、フェイルオーバーをトリガーできます。対象のセカンダリは新しいプライマリに昇格し、旧プライマリは破棄されてリサイクルビンに移動されます。

    - フェイルオーバーが完了すると、Zilliz Cloud は完全なトポロジーを復元するために新しいセカンダリクラスターを自動的に作成します。新しいセカンダリと残りのすべてのセカンダリクラスターは **CREATING** ステータスで開始され、プロビジョニングとデータ同期が完了すると **RUNNING** に移行します。作成に失敗すると、クラスターは **REBUILD_FAILED** ステータスになります。再ビルドを再試行するか、支援が必要な場合は [お問い合わせ](http://support.zilliz.com) ください。

    - フェイルオーバー自体が失敗した場合、クラスターは **ABNORMAL** ステータスに留まります。フェイルオーバーを再試行するか、支援が必要な場合は [お問い合わせ](http://support.zilliz.com) ください。

- **自動復旧**:

    プライマリクラスターの問題が自然に解決すると、手動による介入なしでクラスターは **ABNORMAL** から **RUNNING** に戻ります。この場合、フェイルオーバーは必要ありません。

## スイッチオーバーを実行する\{#perform-a-switchover}

計画的なリージョンのローテーションでは、スイッチオーバーを実行してセカンダリクラスターをプライマリの役割に昇格できます。

### 事前準備\{#before-you-start}

- グローバルクラスター内のすべてのクラスターが **RUNNING** ステータスであること。

- 同期ラグが 30 秒以下であること。ラグがこのしきい値を超えると、スイッチオーバーは拒否されます。[Global Topology](./monitor-global-cluster#global-topology) タブでラグを確認してください。

- Query CU またはレプリカの[スケーリング](./scale-global-cluster)操作が進行中でないこと。

- データのインポートまたはリストアが進行中の場合、スイッチオーバーは続行され、タスクは中断されること。

### 手順\{#procedures}

- **Web コンソール経由**

    次のデモでは、スイッチオーバーを実行する方法を示します。

    <Supademo id="cmnpic07n84n2aburnc12drnr" title=""  />

    <Procedures>

    1. **Global クラスター** ページに移動します。

    1. **Switchover or Failover** をクリックします。

    1. 昇格する対象のセカンダリクラスターを選択します。

    1. Switchover を選択します。

    1. ダイアログで操作を確認します。

    </Procedures>

    スイッチオーバーを開始すると、Zilliz Cloud は対象のセカンダリが現在のプライマリと完全に同期するまで待機し、その後、そのセカンダリを新しいプライマリに昇格させます。

- **RESTful API 経由**

    次の例では、クラスター `in01-secondary` が新しいプライマリクラスターになるようにスイッチオーバーを実行します。API の詳細については、[Switchover Global クラスター](/reference/restful/switchover-global-cluster-v2) を参照してください。

    ```bash
    export BASE_URL="https://api.cloud.zilliz.com"
    export TOKEN="YOUR_API_KEY"
    export globalClusterId="glo-xxxxxxxxxxxxxxxx"
    
    curl --request POST \
    --url "${BASE_URL}/v2/globalClusters/${globalClusterId}/switchover" \
    --header "Authorization: Bearer ${TOKEN}" \
    --header "Content-Type: application/json" \
    -d '{
        "newPrimaryClusterId": "in01-secondary"
    }'
    ```

    出力例は以下の通りです。

    ```bash
    {
      "code": 0,
      "data": {
        "globalClusterId": "glo-xxxxxxxxxxxxxxxx",
        "oldPrimaryClusterId": "in01-primary",
        "newPrimaryClusterId": "in01-secondary",
        "jobId": "job-xxxxxxxxxxxxxxxx"
      }
    }
    ```

### スイッチオーバー後\{#after-the-switchover}

- 元のプライマリはセカンダリクラスターになり、新しいプライマリからレプリケートされたデータの受信を開始します。

- グローバルエンドポイントのルーティングが自動的に更新され、書き込みが新しいプライマリに転送されます。

- 新しい **Global Topology** ビューを確認できます。すべてのクラスターが RUNNING ステータスに戻るはずです。

- バックアップポリシーは新しいプライマリクラスターに自動的に引き継がれます。

## フェイルオーバーを実行する\{#perform-a-failover}

プライマリリージョンで停止が発生し、プライマリクラスターが ABNORMAL ステータスになっている場合は、フェイルオーバーを使用します。

フェイルオーバーは緊急操作です。スイッチオーバーとは異なり、完全なデータ同期は待機しません。プライマリでコミットされたものの、まだ対象のセカンダリにレプリケートされていない書き込みは失われます。データ損失量は、フェイルオーバー時点の同期ラグと等しくなります。

### 事前準備\{#before-you-start}

- プライマリクラスターに到達できず、ABNORMAL ステータスであることを確認すること。

- 昇格するセカンダリクラスターを特定すること。使用可能なセカンダリが複数ある場合は、同期ラグが最も小さいもの（プライマリの最新状態に最も近いもの）を選択してください。

### 手順\{#procedures}

- **Web コンソール経由**

    次のデモでは、フェイルオーバーを実行する方法を示します。

    <Supademo id="cmnpile4s01nlzz0j6ryixd11" title=""  />

    <Procedures>

    1. **Global クラスター** ページに移動します。

    1. **Switchover or Failover** をクリックします。

    1. 昇格する対象のセカンダリクラスターを選択します。

    1. Failover を選択します。

    1. ダイアログで操作を確認します。

    </Procedures>

    <Admonition type="info" title="Notes">

    フェイルオーバーが失敗した場合、クラスターは ABNORMAL ステータスに留まります。フェイルオーバー操作を再試行するか、[サポートチケットを作成](http://support.zilliz.com) してください。

    </Admonition>

- **RESTful API 経由** 

    次の例では、クラスター `in01-secondary` が強制的にプライマリに昇格されるようにフェイルオーバーを実行します。API の詳細については、[Failover Global Cluster](/reference/restful/failover-global-cluster-v2) を参照してください。

    ```bash
    curl --request POST \
      --url "${BASE_URL}/v2/globalClusters/${globalClusterId}/failover" \
      --header "Authorization: Bearer ${TOKEN}" \
      --header "Accept: application/json" \
      --header "Content-Type: application/json" \
      --data-raw '{
        "newPrimaryClusterId": "in01-secondary"
      }'
    ```

    出力例は以下の通りです。

    ```bash
    {
      "code": 0,
      "data": {
        "globalClusterId": "glo-xxxxxxxxxxxxxxxx",
        "oldPrimaryClusterId": "in01-primary",
        "newPrimaryClusterId": "in01-secondary",
        "jobId": "job-xxxxxxxxxxxxxxxx"
      }
    }
    ```

### フェイルオーバー後\{#after-the-failover}

- 元のプライマリは破棄され、リサイクルビンに移動されます。**Global Topology** ビューには表示されなくなります。

- 完全なグローバルトポロジーを復元するために、新しいセカンダリクラスターが自動的に作成されます。新しいセカンダリのプロビジョニング中は、グローバルトポロジーに表示されません。代わりに、グローバルクラスターページに *「新しいセカンダリクラスターが作成され、まもなく使用可能になります。」* というバナーが表示されます。

- 残りのセカンダリクラスターも再ビルドのために CREATING ステータスに移行し、再ビルドが完了すると RUNNING になります。

- グローバルエンドポイントが更新され、書き込みが新しいプライマリに転送されます。

- バックアップポリシーは新しいプライマリクラスターに自動的に引き継がれます。

## ルーティングの動作\{#routing-behavior}

次の表は、各操作の実行中および実行後に、グローバルエンドポイントとパブリックエンドポイントがどのように動作するかをまとめたものです。

<table>
   <tr>
     <th><p><strong>エンドポイントタイプ</strong></p></th>
     <th><p><strong>スイッチオーバー中</strong></p></th>
     <th><p><strong>フェイルオーバー中</strong></p></th>
     <th><p><strong>完了後</strong></p></th>
   </tr>
   <tr>
     <td><p>グローバルエンドポイント</p></td>
     <td><ul><li><p>書き込みは一時的に停止され、その後新しいプライマリにルーティングされます。</p></li><li><p>読み取りは継続されます。</p></li></ul></td>
     <td><ul><li><p>新しいプライマリが昇格されるまで、書き込みは利用できません。</p></li><li><p>読み取りはセカンダリで利用できます。</p></li></ul></td>
     <td><ul><li><p>書き込みと読み取りは、新しいプライマリとセカンダリに自動的にルーティングされます。</p></li><li><p>コードの変更は不要です。</p></li></ul></td>
   </tr>
   <tr>
     <td><p>パブリックエンドポイント</p></td>
     <td><ul><li><p>各クラスターのパブリックエンドポイントは変更されません。</p></li><li><p>旧プライマリはセカンダリになります。</p></li></ul></td>
     <td><ul><li><p>旧プライマリは破棄されます。</p></li><li><p>新しいプライマリのパブリックエンドポイントは書き込みを受け付けます。</p></li></ul></td>
     <td><ul><li>書き込みには、新しいプライマリのパブリックエンドポイントを使用するようにアプリケーションを更新してください。</li></ul></td>
   </tr>
</table>

## 進行中のタスクへの影響\{#impact-on-in-progress-tasks}

次の表は、スイッチオーバーおよびフェイルオーバー中に進行中のタスクがどのように処理されるかをまとめたものです。

| **タスク** | **スイッチオーバー中** | **フェイルオーバー中** |
| --- | --- | --- |
| バックアップ | タスクは失敗します。スイッチオーバーの完了後、新しいプライマリで自動的に再試行されます。 | タスクは失敗します。フェイルオーバーの完了後、新しいプライマリで自動的に再試行されます。 |
| インポート | スイッチオーバーは続行され、インポートは中断されます。 | フェイルオーバーは続行され、インポートは中断されます。 |
| リストア | スイッチオーバーは続行され、リストアは中断されます。 | フェイルオーバーは続行され、リストアは中断されます。 |
| Query CU のスケーリング | スケーリングの進行中は、スイッチオーバーがブロックされます。 | タスクは失敗します。フェイルオーバーの完了後に再試行されます。 |
| レプリカのスケーリング | スケーリングの進行中は、スイッチオーバーがブロックされます。 | タスクは失敗します。フェイルオーバーの完了後に再試行されます。 |
