---
title: "デプロイとプランの比較 | Cloud"
slug: /select-zilliz-cloud-service-plans
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud は、ワークロード、信頼性、コンプライアンス、データ主権、インフラストラクチャに関するさまざまな要件に対応するため、複数のデプロイおよびプロジェクトプランのオプションを提供しています。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-select-zilliz-cloud-service-plans
sidebar_label: "プランの比較"
sidebar_position: 6
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/select-zilliz-cloud-service-plans/source.md"

---

import Admonition from '@theme/Admonition';

# デプロイとプランの比較

Zilliz Cloud は、ワークロード、信頼性、コンプライアンス、データ主権、インフラストラクチャに関するさまざまな要件に対応するため、複数のデプロイおよびプロジェクトプランのオプションを提供しています。

リソースをデプロイする前に、まず **SaaS** と **BYOC** のどちらを使用するかを決定する必要があります。これにより、インフラストラクチャを誰が運用し、データプレーン環境をどこで実行するかが決まります。

- **SaaS** を選択した場合は、そのプロジェクト内のリソースで利用できる機能、SLA、コンプライアンス機能を定義するプロジェクトプランを選択します。

- **BYOC** を選択した場合、機能のサポートは SaaS Business Critical プランと一致します。


このガイドでは、Zilliz Cloud のプランを比較し、[プロジェクトを作成する](/docs/manage-projects) 前に適切なプランを選択する方法を説明します。


## デプロイの選択（SaaS と BYOC）\{#select-deployment-saas-vs-byoc}

| **判断要素** | **次の場合に SaaS を選択** | **次の場合に BYOC を選択** |
| --- | --- | --- |
| インフラストラクチャの所有権 | Zilliz によるインフラストラクチャの運用を希望する場合。 | 組織がクラウドアカウントと VPC/VNet, およびデータプレーン環境を所有する必要がある場合。 |
| データ主権 | リージョンレベルの管理で十分な場合。 | データを自社のクラウドアカウント内に保持する必要がある場合。 |
| ネットワーキング | パブリックエンドポイントまたは標準のプライベートネットワーキングを使用できる場合。 | 顧客の VPC/VNet-local アクセスとプライベートエンドポイントのパターンが必要な場合。 |
| コンプライアンス | SaaS プランの管理機能が要件を満たす場合。 | 要件で顧客管理のインフラストラクチャまたはより厳格なクラウドガバナンスが求められる場合。 |
| コストモデル | パッケージ化された SaaS の請求を希望する場合。 | Zilliz BYOC の料金と自社のクラウドプロバイダーの割引およびコミットメントを組み合わせる場合。 |
| 運用 | 運用負担を最小限にしたい場合。 | 共有のクラウド、ネットワーク、ストレージ、セキュリティの責任を管理できる場合。 |

## プランを選択する\{#select-plan}

**BYOC** を選択した場合は、さらにプランを選択する必要はありません。**BYOC** の機能サポートは SaaS Business Critical プランと同じです。**SaaS** デプロイを選択した場合は、次のオプションからプランを選択する必要があります：

- **Standard:** Standard プランは、重要度の低いワークロード向けに調整されています。プロトタイプやテスト環境に最適です。詳細は、[Zilliz Cloud の料金](https://zilliz.com/pricing) を参照してください。

- **Enterprise:** Enterprise プランは、エンタープライズグレードの信頼性と管理機能を提供します。本番アプリケーションに最適です。詳細は、[Zilliz Cloud の料金](https://zilliz.com/pricing) を参照してください。

- **Business Critical**: Business Critical プランは、規制要件に対応し、最大限の回復性を備えています。医療、金融、ミッションクリティカルなシステムに最適です。Business Critical プランを選択するには、[営業担当者にお問い合わせください](http://zilliz.com/contact-sales)。


<table>
   <tr>
     <th><p><strong>機能</strong></p></th>
     <th><p><strong>Standard（SaaS）</strong></p></th>
     <th><p><strong>Enterprise（SaaS）</strong></p></th>
     <th><p><strong>Business Critical（SaaS）および BYOC</strong></p></th>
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
     <td><p>オートスケーリング（<a href="./scheduled-scaling">スケジュールされた</a>スケーリングおよび <a href="./auto-scaling">動的</a>スケーリングを含む）</p></td>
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
     <td><p><a href="/docs/metrics-alerts-reference">メトリクスとアラート</a></p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p>オブザーバビリティ統合（<a href="/docs/integrate-with-datadog">Datadog</a>、<a href="/docs/prometheus-monitoring">Prometheus</a>）</p></td>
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
     <td><p><a href="./create-backup">基本のバックアップと復元</a></p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p>クロスリージョンバックアップ</p></td>
     <td><p>❌</p></td>
     <td><p>❌</p></td>
     <td><p>✅</p><Admonition type="info" title="Note"> クロスリージョンバックアップは現在 BYOC ではサポートされていません。 </Admonition></td>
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
     <td><p><a href="./setup-console-ip-allowlist">コンソールの IP 許可リスト</a></p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p>クラスターの IP 許可リスト</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p><Admonition type="info" title="Note"> クラスターの IP 許可リストは現在 BYOC ではサポートされていません。 </Admonition></td>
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
