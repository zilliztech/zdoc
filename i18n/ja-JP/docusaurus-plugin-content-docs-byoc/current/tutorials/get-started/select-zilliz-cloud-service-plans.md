---
title: "デプロイとプランの比較 | BYOC"
slug: /select-zilliz-cloud-service-plans
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud では、さまざまなワークロード、信頼性、コンプライアンス、データ主権、インフラストラクチャの要件に合わせて、複数のデプロイおよびプロジェクトプランのオプションを提供しています。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-select-zilliz-cloud-service-plans
sidebar_label: "プランの比較"
sidebar_position: 6
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/select-zilliz-cloud-service-plans/source.md"

---

import Admonition from '@theme/Admonition';

# デプロイとプランの比較

Zilliz Cloud では、さまざまなワークロード、信頼性、コンプライアンス、データ主権、インフラストラクチャの要件に合わせて、複数のデプロイおよびプロジェクトプランのオプションを提供しています。

リソースをデプロイする前に、まず **SaaS** と **BYOC** のどちらを使用するかを決定する必要があります。これにより、インフラストラクチャの運用者とデータプレーン環境の実行場所が決まります。

- **SaaS** を選択する場合は、そのプロジェクト内のリソースで利用できる機能、SLA、コンプライアンス機能を定義するプロジェクトプランを選択します。

- **BYOC** を選択する場合、機能サポートは SaaS の Business Critical プランと同じです。


## デプロイの選択（SaaS と BYOC）\{#select-deployment-saas-vs-byoc}

| **判断基準** | **SaaS を選択する場合** | **BYOC を選択する場合** |
| --- | --- | --- |
| インフラストラクチャの所有権 | Zilliz がインフラストラクチャを運用することを希望します。 | 組織がクラウドアカウント、VPC/VNet, およびデータプレーン環境を所有する必要があります。 |
| データ主権 | リージョンレベルの制御で十分です。 | データを自社のクラウドアカウント内に保持する必要があります。 |
| ネットワーキング | パブリックエンドポイントまたは標準的なプライベートネットワーキングを利用できます。 | 顧客の VPC/VNet-local アクセスとプライベートエンドポイントパターンが必要です。 |
| コンプライアンス | SaaS プランのコントロールが要件を満たしています。 | 要件として、顧客が管理するインフラストラクチャまたはより厳格なクラウドガバナンスが求められます。 |
| コストモデル | パッケージ化された SaaS の請求を希望します。 | Zilliz の BYOC 価格と、自社のクラウドプロバイダーの割引およびコミットメントを組み合わせたいと考えています。 |
| 運用 | 運用負担を最小限にしたいと考えています。 | 共有クラウド、ネットワーク、ストレージ、セキュリティの責任を管理できます。 |

## プランの選択\{#select-plan}

**BYOC** を選択する場合、プランをさらに選択する必要はありません。**BYOC** の機能サポートは SaaS の Business Critical プランと同じです。**SaaS** デプロイを選択する場合は、次のオプションからプランを選択する必要があります。

- **Standard:** Standard プランは、重要度の低いワークロード向けに調整されています。プロトタイプおよびテスト環境に最適です。詳細は、[Zilliz Cloud の料金](https://zilliz.com/pricing) を参照してください。

- **Enterprise:** Enterprise プランは、エンタープライズグレードの信頼性とコントロールを提供します。本番アプリケーションに最適です。詳細は、[Zilliz Cloud の料金](https://zilliz.com/pricing) を参照してください。

- **Business Critical**: Business Critical プランは、規制対応が可能で、最大限の回復性を備えています。ヘルスケア、金融、ミッションクリティカルシステムに最適です。Business Critical プランを選択するには、[営業担当者に問い合わせてください](http://zilliz.com/contact-sales)。



<table>
   <tr>
     <th><p><strong>機能</strong></p></th>
     <th><p><strong>Standard（SaaS）</strong></p></th>
     <th><p><strong>Enterprise（SaaS）</strong></p></th>
     <th><p><strong>Business Critical（SaaS）と BYOC</strong></p></th>
   </tr>
   <tr>
     <td><p>稼働率 SLA</p></td>
     <td><p>--</p></td>
     <td><p>99.95%</p></td>
     <td><ul><li><p>Business Critical: 99.99%（マルチレプリカが有効な場合）</p></li><li><p>BYOC: 99.95%</p></li></ul></td>
   </tr>
   <tr>
     <td><p><a href="./manual-scaling">手動スケーリング</a></p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p>自動スケーリング（<a href="./scheduled-scaling">スケジュールされたスケーリング</a>と<a href="./auto-scaling">動的スケーリング</a>を含む）</p></td>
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
     <td><p>マイグレーション</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="/docs/byoc/metrics-alerts-reference">メトリクスとアラート</a></p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p>可観測性インテグレーション（<a href="/docs/integrate-with-datadog">Datadog</a>、<a href="/docs/byoc/prometheus-monitoring">Prometheus</a>）</p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="/docs/manage-snapshots">スナップショット</a></p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./create-backup">基本的なバックアップとリストア</a></p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p>クロスリージョンバックアップ</p></td>
     <td><p>❌</p></td>
     <td><p>❌</p></td>
     <td><p>✅</p><Admonition type="info" title="Note"> クロスリージョンバックアップは、現在 BYOC ではサポートされていません。 </Admonition></td>
   </tr>
   <tr>
     <td><p>ストレージインテグレーション（AWS S3、Google Cloud Storage、Azure Blob Storage）</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="/docs/byoc/access-control-overview">ロールベースアクセス制御（RBAC）</a></p></td>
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
     <td><p>✅</p><Admonition type="info" title="Note"> クラスター IP 許可リストは、現在 BYOC ではサポートされていません。 </Admonition></td>
   </tr>
   <tr>
     <td><p>プライベートエンドポイント</p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="/docs/byoc/cmek">顧客管理暗号化キー（CMEK）</a></p></td>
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

