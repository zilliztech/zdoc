---
title: "デプロイメントとプランの比較 | Cloud"
slug: /select-zilliz-cloud-service-plans
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud は、ワークロード、信頼性、コンプライアンス、データ主権、インフラストラクチャのさまざまな要件に対応できるよう、複数のデプロイメントおよびプロジェクトプランのオプションを提供しています。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-select-zilliz-cloud-service-plans
sidebar_label: "プランの比較"
sidebar_position: 6
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/select-zilliz-cloud-service-plans/source.md"

---

import Admonition from '@theme/Admonition';

# デプロイメントとプランの比較

Zilliz Cloud は、ワークロード、信頼性、コンプライアンス、データ主権、インフラストラクチャのさまざまな要件に対応するため、複数のデプロイメントとプロジェクトプランのオプションを提供しています。

リソースをデプロイする前に、まず **SaaS** または **BYOC** のどちらを使用するかを決定する必要があります。これにより、インフラストラクチャを誰が運用し、データプレーン環境をどこで実行するかが決まります。

- **SaaS** を選択する場合は、次に、そのプロジェクト内のリソースで利用できる機能、SLA、コンプライアンス機能を定義するプロジェクトプランを選択します。

- **BYOC** を選択する場合、機能サポートは SaaS の Business Critical プランと同等です。


このガイドを使用して Zilliz Cloud のプランを比較し、[プロジェクトを作成する](/docs/manage-projects) 前に適切なプランを選択してください。


## デプロイメントを選択する（SaaS と BYOC）\{#select-deployment-saas-vs-byoc}

| **判断要素** | **SaaS を選択する場合** | **BYOC を選択する場合** |
| --- | --- | --- |
| インフラストラクチャの所有権 | インフラストラクチャの運用を Zilliz に任せたい場合です。 | 組織がクラウドアカウント、VPC/VNet, データプレーン環境を所有する必要がある場合です。 |
| データ主権 | リージョンレベルの制御で十分です。 | データを自社のクラウドアカウント内に保持する必要があります。 |
| ネットワーク | パブリックエンドポイントまたは標準のプライベートネットワーキングで問題ない場合です。 | 顧客の VPC/VNet-local アクセスとプライベートエンドポイントパターンが必要な場合です。 |
| コンプライアンス | SaaS プランの制御が要件を満たしている場合です。 | 顧客が制御するインフラストラクチャまたはより厳格なクラウドガバナンスが要件で求められる場合です。 |
| コストモデル | パッケージ化された SaaS の請求を希望する場合です。 | Zilliz の BYOC 料金と、自社のクラウドプロバイダーの割引およびコミットメントを組み合わせたい場合です。 |
| 運用 | 運用負担を最小限にしたい場合です。 | クラウド、ネットワーク、ストレージ、セキュリティの共有責任を管理できる場合です。 |

## プランを選択する\{#select-plan}

BYOC を選択した場合、プランをさらに選択する必要はありません。BYOC の機能サポートは SaaS の Business Critical プランと同じです。SaaS デプロイメントを選択した場合は、次のオプションからプランを選択する必要があります：

- **Standard:** Standard プランは、非クリティカルなワークロード向けに調整されています。プロトタイプおよびテスト環境に最適です。詳細は、[Zilliz Cloud の料金](https://zilliz.com/pricing) を参照してください。

- **Enterprise:** Enterprise プランは、エンタープライズグレードの信頼性と制御を提供します。本番アプリケーションに最適です。詳細は、[Zilliz Cloud の料金](https://zilliz.com/pricing) を参照してください。

- **Business Critical**: Business Critical プランは、規制対応の準備が整っており、最大限の回復性を備えています。医療、金融、ミッションクリティカルなシステムに最適です。Business Critical プランを選択するには、[営業担当者へのお問い合わせ](http://zilliz.com/contact-sales) が必要です。


<table>
   <tr>
     <th><p><strong>機能</strong></p></th>
     <th><p><strong>Standard（SaaS）</strong></p></th>
     <th><p><strong>Enterprise（SaaS）</strong></p></th>
     <th><p><strong>Business Critical（SaaS）および BYOC</strong></p></th>
   </tr>
   <tr>
     <td><p>稼働時間 SLA</p></td>
     <td><p>--</p></td>
     <td><p>99.95%</p></td>
     <td><ul><li><p>Business Critical：99.99%（マルチレプリカが有効な場合）</p></li><li><p>BYOC：99.95%</p></li></ul></td>
   </tr>
   <tr>
     <td><p><a href="./manual-scaling">手動スケーリング</a></p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p>オートスケーリング（<a href="./scheduled-scaling">スケジュールされた</a>スケーリングおよび<a href="./auto-scaling">動的な</a>スケーリングを含む）</p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./auto-scaling">レプリカ</a></p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./global-cluster-explained">グローバルクラスター</a></p></td>
     <td><p>❌</p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./create-lake-search-cluster">Lake-Search</a></p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./external-volume">ボリューム</a></p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p>移行</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="/docs/metrics-alerts-reference">Metrics & alerts</a></p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p>可観測性統合（<a href="/docs/integrate-with-datadog">Datadog</a>、<a href="/docs/prometheus-monitoring">Prometheus</a>）</p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./manage-snapshots">スナップショット</a></p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./create-backup">基本的なバックアップと復元</a></p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p>リージョン間バックアップ</p></td>
     <td><p>❌</p></td>
     <td><p>❌</p></td>
     <td><p>✅</p><Admonition type="info" title="Note"> BYOC では現在、リージョン間バックアップはサポートされていません。 </Admonition></td>
   </tr>
   <tr>
     <td><p>ストレージ統合（AWS S3、Google Cloud Storage、Azure Blob Storage）</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="/docs/access-control-overview">ロールベースアクセス制御（RBAC）</a></p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./single-sign-on">シングルサインオン（SSO）</a></p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./scim-provisioning-overview">SCIM（System for Cross-domain Identity Management）</a></p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./setup-console-ip-allowlist">コンソール IP 許可リスト</a></p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p>クラスター IP 許可リスト</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p><Admonition type="info" title="Note"> BYOC では現在、クラスター IP 許可リストはサポートされていません。 </Admonition></td>
   </tr>
   <tr>
     <td><p>プライベートエンドポイント</p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="/docs/cmek">顧客管理の暗号化キー（CMEK）</a></p></td>
     <td><p>❌</p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./audit-logs">監査ログ</a></p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./access-log-overview">アクセスログ</a></p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
</table>
