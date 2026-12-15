---
title: "スイッチオーバーとフェイルオーバー | Cloud"
slug: /switchover-and-failover
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud グローバルクラスターは、プライマリクラスターをホストするリージョンを変更する 2つの操作をサポートしています | Cloud"
type: origin
displayed_sidebar: default
token: cloud-switchover-and-failover
sidebar_label: "スイッチオーバーとフェイルオーバー"
sidebar_position: 4
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/switchover-and-failover/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# スイッチオーバーとフェイルオーバー

<FeatureNote variant="plan" titleHref="/docs/select-zilliz-cloud-service-plans">

この機能は、Business Critical（SaaS）および BYOC デプロイメントでのみ利用できます。

</FeatureNote>

<FeatureNote variant="region" titleHref="/docs/cloud-providers-and-regions">

この機能は、サポートされているすべての AWS リージョンで利用できます。また、Google Cloud の `us-central1` および `us-east4` リージョンでは、リクエストに応じて利用できます。この機能は Microsoft Azure では利用できません。

</FeatureNote>

Zilliz Cloud グローバルクラスターは、プライマリクラスターをホストするリージョンを変更する 2つの操作をサポートしています。

- **スイッチオーバー**: 同期されたセカンダリクラスターをプライマリクラスターに昇格させる、計画的なデータ損失ゼロの操作です。

- **フェイルオーバー**: プライマリリージョンで停止が発生した後に、セカンダリクラスターをプライマリクラスターに昇格させる緊急復旧操作です。

このページでは、各操作を使用する状況、操作方法、および操作中と操作後に想定される動作について説明します。

## 概要\{#overview}

### スイッチオーバーとフェイルオーバーの比較\{#switchover-vs-failover}

次の表は、2つの操作を比較したものです。


<table>
   <tr>
     <th></th>
     <th><p><strong>スイッチオーバー</strong></p></th>
     <th><p><strong>フェイルオーバー</strong></p></th>
   </tr>
   <tr>
     <td><p><strong>使用する状況</strong></p></td>
     <td><p>計画的な操作: リージョンローテーション、コンプライアンス要件、データレジデンシーの変更。</p></td>
     <td><p>プライマリリージョンでの計画外の停止または障害。</p></td>
   </tr>
   <tr>
     <td><p><strong>トリガー</strong></p></td>
     <td><p>すべてのプライマリクラスターとセカンダリクラスターが実行中の場合に、手動で開始します。</p></td>
     <td><p>プライマリクラスターが異常になった場合に、復旧操作として手動で開始します。</p></td>
   </tr>
   <tr>
     <td><p><strong>データ損失（RPO）</strong></p></td>
     <td><p>0 — データ損失はありません。完全なデータ同期が完了した後にのみ昇格が行われます。</p></td>
     <td><p>フェイルオーバー時点の同期ラグと同じです。</p></td>
   </tr>
   <tr>
     <td><p><strong>ダウンタイム（RTO）</strong></p></td>
     <td><p>ほぼゼロです。グローバルエンドポイントは自動的に再ルーティングされます。</p></td>
     <td><p>通常は数分程度です。</p></td>
   </tr>
   <tr>
     <td><p><strong>事前準備</strong></p></td>
     <td><ul><li><p>すべてのクラスターが RUNNING ステータスである必要があります。</p></li><li><p>同期ラグは 30 秒以下である必要があります。ラグがこのしきい値を超える場合、スイッチオーバーは拒否されます。</p></li></ul></td>
     <td><ul><li><p>いつでもトリガーできます（高リスク操作）。</p></li><li><p>少なくとも 1つのセカンダリクラスターに到達できる必要があります。</p></li></ul></td>
   </tr>
   <tr>
     <td><p><strong>以前のプライマリクラスターの扱い</strong></p></td>
     <td><p>セカンダリクラスターに降格されます。</p></td>
     <td><p>破棄され、<a href="/docs/use-recycle-bin">リサイクルビン</a>に移動されます。新しいセカンダリクラスターが自動的に作成されます。</p></td>
   </tr>
   <tr>
     <td><p><strong>アプリケーションの変更</strong></p></td>
     <td><p>グローバルエンドポイントを使用している場合は不要です。ルーティングは自動的に更新されます。詳細は、<a href="./connect-to-global-cluster">グローバルクラスターへの接続</a>を参照してください。</p></td>
     <td><p>グローバルエンドポイントを使用している場合は不要です。ルーティングは自動的に更新されます。詳細は、<a href="./connect-to-global-cluster">グローバルクラスターへの接続</a>を参照してください。</p></td>
   </tr>
</table>



### クラスターステータスの遷移\{#cluster-status-transitions}

次の図は、スイッチオーバー、フェイルオーバー、自動回復の各操作中にクラスターステータスがどのように変化するかを示しています。

![JO4VwcCq5hlf7Qb6khwcmdDKnJf](https://zdoc-images.s3.us-west-2.amazonaws.com/JO4VwcCq5hlf7Qb6khwcmdDKnJf.png)

- **スイッチオーバー:**

    - スイッチオーバーは、ターゲットのセカンダリクラスターが現在のプライマリクラスターと同期している間、クラスターを **RUNNING** から **SWITCHING** に遷移させます。同期が完了すると、ターゲットのセカンダリクラスターが新しいプライマリクラスターに昇格し、元のプライマリクラスターはセカンダリクラスターに降格されます。その後、両方のクラスターは新しいロールで **RUNNING** に戻ります。

    - タイムアウト期間内に同期が完了しない場合、スイッチオーバーはロールバックされます。両方のクラスターは元のロールを維持したまま **RUNNING** に戻ります。

- **フェイルオーバー**:

    - 障害または停止によりプライマリクラスターが **ABNORMAL** ステータスになると、フェイルオーバーをトリガーできます。ターゲットのセカンダリクラスターは新しいプライマリクラスターに昇格し、以前のプライマリクラスターは破棄されてリサイクルビンに移動されます。

    - フェイルオーバーが完了すると、Zilliz Cloud はグローバルトポロジー全体を復元するために新しいセカンダリクラスターを自動的に作成します。新しいセカンダリクラスターと残りのすべてのセカンダリクラスターは **CREATING** ステータスで開始し、プロビジョニングとデータ同期が完了すると **RUNNING** に遷移します。作成に失敗した場合、クラスターは **REBUILD_FAILED** ステータスになります。再構築を再試行するか、サポートについて[お問い合わせ](http://support.zilliz.com)ください。

    - フェイルオーバー自体に失敗した場合、クラスターは **ABNORMAL** ステータスに残ります。フェイルオーバーを再試行するか、サポートについて[お問い合わせ](http://support.zilliz.com)ください。

- **自動回復**:

    プライマリクラスターの問題が自然に解決すると、手動介入なしでクラスターは **ABNORMAL** から **RUNNING** に遷移します。この場合、フェイルオーバーは不要です。

## スイッチオーバーを実行する\{#perform-a-switchover}

計画的なリージョンローテーションでは、スイッチオーバーを実行してセカンダリクラスターをプライマリロールに昇格できます。

### 事前準備\{#before-you-start}

- グローバルクラスター内のすべてのクラスターが **RUNNING** ステータスであること。

- 同期ラグが 30 秒以下であること。ラグがこのしきい値を超える場合、スイッチオーバーは拒否されます。[Global Topology](./monitor-global-cluster#global-topology) タブでラグを確認してください。

- Query CU またはレプリカの[スケーリング](./scale-global-cluster)操作が進行中でないこと。

- データのインポートまたはリストアが進行中の場合、スイッチオーバーが続行され、タスクが中断されること。

### 手順\{#procedures}

- **Web コンソール経由**

    次のデモは、スイッチオーバーを実行する方法を示しています。

    <Supademo id="cmnpic07n84n2aburnc12drnr" title=""  />

    <Procedures>

    1. **Global Cluster** ページに移動します。

    1. **Switchover or Failover** をクリックします。

    1. 昇格するターゲットのセカンダリクラスターを選択します。

    1. Switchover を選択します。

    1. ダイアログで操作を確認します。

    </Procedures>

    スイッチオーバーを開始すると、Zilliz Cloud はターゲットのセカンダリクラスターが現在のプライマリクラスターと完全に同期するまで待機し、その後、そのクラスターを新しいプライマリクラスターに昇格させます。

- **RESTful API 経由**

    次の例では、クラスター `in01-secondary` が新しいプライマリクラスターになるようにスイッチオーバーを実行します。API の詳細は、[Switchover Global Cluster](/reference/restful/switchover-global-cluster-v2) を参照してください。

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

### スイッチオーバー完了後\{#after-the-switchover}

- 元のプライマリクラスターはセカンダリクラスターになり、新しいプライマリクラスターからレプリケートされたデータの受信を開始します。

- グローバルエンドポイントのルーティングが自動的に更新され、書き込みが新しいプライマリクラスターに転送されます。

- 新しい **Global Topology** ビューを確認できます。すべてのクラスターが RUNNING ステータスに戻っているはずです。

- バックアップポリシーは自動的に新しいプライマリクラスターに引き継がれます。

## フェイルオーバーを実行する\{#perform-a-failover}

プライマリリージョンで停止が発生し、プライマリクラスターが ABNORMAL ステータスにある場合は、フェイルオーバーを使用します。

フェイルオーバーは緊急操作用です。スイッチオーバーとは異なり、完全なデータ同期を待機しません。プライマリクラスターでコミットされたものの、ターゲットのセカンダリクラスターにまだレプリケートされていない書き込みは失われます。データ損失量は、フェイルオーバー時点の同期ラグと同じです。

### 事前準備\{#before-you-start-1}

- プライマリクラスターに到達できず、ABNORMAL ステータスであることを確認してください。

- 昇格するセカンダリクラスターを特定してください。複数のセカンダリクラスターが利用可能な場合は、同期ラグが最も小さい（プライマリクラスターの最新状態に最も近い）ものを選択してください。

### 手順\{#procedures-1}

- **Web コンソール経由**

    次のデモは、フェイルオーバーを実行する方法を示しています。

    <Supademo id="cmnpile4s01nlzz0j6ryixd11" title=""  />

    <Procedures>

    1. **Global Cluster** ページに移動します。

    1. **Switchover or Failover** をクリックします。

    1. 昇格するターゲットのセカンダリクラスターを選択します。

    1. Failover を選択します。

    1. ダイアログで操作を確認します。

    </Procedures>

    <Admonition type="info" title="Notes">

    フェイルオーバーに失敗した場合、クラスターは ABNORMAL ステータスに残ります。フェイルオーバー操作を再試行するか、[サポートチケットを作成](http://support.zilliz.com)してください。

    </Admonition>

- **RESTful API 経由**

    次の例では、クラスター `in01-secondary` を強制的にプライマリクラスターに昇格させるためにフェイルオーバーを実行します。API の詳細は、[Failover Global Cluster](/reference/restful/failover-global-cluster-v2) を参照してください。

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

### フェイルオーバー完了後\{#after-the-failover}

- 元のプライマリクラスターは破棄され、リサイクルビンに移動されます。**Global Topology** ビューには表示されなくなります。

- 新しいセカンダリクラスターが自動的に作成され、グローバルトポロジー全体が復元されます。新しいセカンダリクラスターのプロビジョニング中は、そのクラスターはグローバルトポロジーに表示されません。代わりに、グローバルクラスターページに「新しいセカンダリクラスターが作成され、まもなく利用可能になります。」というバナーが表示されます。

- 残りのセカンダリクラスターも再構築のために CREATING ステータスに遷移し、再構築が完了すると RUNNING ステータスになります。

- グローバルエンドポイントが更新され、書き込みが新しいプライマリクラスターに転送されます。

- バックアップポリシーは自動的に新しいプライマリクラスターに引き継がれます。

## ルーティング動作\{#routing-behavior}

次の表は、グローバルエンドポイントとパブリックエンドポイントが各操作中および操作後にどのように動作するかをまとめたものです。

<table>
   <tr>
     <th><p><strong>エンドポイントの種類</strong></p></th>
     <th><p><strong>スイッチオーバー中</strong></p></th>
     <th><p><strong>フェイルオーバー中</strong></p></th>
     <th><p><strong>完了後</strong></p></th>
   </tr>
   <tr>
     <td><p>グローバルエンドポイント</p></td>
     <td><ul><li><p>書き込みは一時的に停止し、その後新しいプライマリクラスターにルーティングされます。</p></li><li><p>読み取りは継続されます。</p></li></ul></td>
     <td><ul><li><p>新しいプライマリクラスターが昇格されるまで、書き込みは利用できません。</p></li><li><p>読み取りはセカンダリクラスターで利用できます。</p></li></ul></td>
     <td><ul><li><p>書き込みと読み取りは、新しいプライマリクラスターとセカンダリクラスターに自動的にルーティングされます。</p></li><li><p>コードの変更は不要です。</p></li></ul></td>
   </tr>
   <tr>
     <td><p>パブリックエンドポイント</p></td>
     <td><ul><li><p>各クラスターのパブリックエンドポイントは変更されません。</p></li><li><p>以前のプライマリクラスターはセカンダリクラスターになります。</p></li></ul></td>
     <td><ul><li><p>以前のプライマリクラスターは破棄されます。</p></li><li><p>新しいプライマリクラスターのパブリックエンドポイントが書き込みを受け付けます。</p></li></ul></td>
     <td><ul><li>新しいプライマリクラスターのパブリックエンドポイントを書き込みに使用するように、アプリケーションを更新してください。</li></ul></td>
   </tr>
</table>

## 進行中のタスクへの影響\{#impact-on-in-progress-tasks}

次の表は、スイッチオーバー中およびフェイルオーバー中に進行中のタスクがどのように処理されるかをまとめたものです。

| **タスク** | **スイッチオーバー中** | **フェイルオーバー中** |
| --- | --- | --- |
| バックアップ | タスクは失敗します。スイッチオーバー完了後、新しいプライマリクラスターで自動的に再試行されます。 | タスクは失敗します。フェイルオーバー完了後、新しいプライマリクラスターで自動的に再試行されます。 |
| インポート | スイッチオーバーは続行され、インポートは中断されます。 | フェイルオーバーは続行され、インポートは中断されます。 |
| リストア | スイッチオーバーは続行され、リストアは中断されます。 | フェイルオーバーは続行され、リストアは中断されます。 |
| Query CU スケーリング | スケーリングの進行中は、スイッチオーバーがブロックされます。 | タスクは失敗します。フェイルオーバー完了後に再試行されます。 |
| レプリカスケーリング | スケーリングの進行中は、スイッチオーバーがブロックされます。 | タスクは失敗します。フェイルオーバー完了後に再試行されます。 |
