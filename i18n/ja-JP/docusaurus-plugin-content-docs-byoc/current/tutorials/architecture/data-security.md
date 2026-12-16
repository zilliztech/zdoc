---
title: "データセキュリティ | BYOC"
slug: /data-security
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "データセキュリティは Zilliz Cloud に不可欠な要素です。このドキュメントでは、Zilliz Cloud がデータを包括的に保護するために実施している主な対策とポリシーをまとめています。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-data-security
sidebar_label: "データセキュリティ"
sidebar_position: 3
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/data-security/source.md"

---

import Admonition from '@theme/Admonition';

# データセキュリティ

データセキュリティは Zilliz Cloud に不可欠な要素です。このドキュメントでは、Zilliz Cloud がデータを包括的に保護するために実施している主な対策とポリシーをまとめています。

## アカウントとプライバシーの保護\{#account-and-privacy-protection}

Zilliz Cloud は、ユーザーデータを登録時から次のように保護します。

- 高度な暗号化アルゴリズム（SHA-256、bcrypt）を使用します。

- ユーザー名やパスワードを内部に保存しない厳格なポリシーを遵守します。


## BYOC における VPC の分離\{#vpc-isolation-in-byoc}

Zilliz は、BYOC ソリューションにおけるデータセキュリティを確保するため、お客様の VPC と Zilliz の VPC を分離しています。詳細は、[BYOC の概要](/docs/byoc/byoc-intro) の [セキュリティ保証](/docs/byoc/byoc-intro#security-assurance) を参照してください。


## データの分離とレジデンシー\{#data-isolation-and-residency}

Zilliz Cloud は、クラスターに強固な分離と保護を提供します。



- **複数のデータレジデンシーオプション**: 希望するクラウドプロバイダーとリージョンにクラスターを作成できます。


- **Dedicated ネームスペース:** 各専用クラスターは、カスタマイズされたネットワークポリシーを備えた分離されたネームスペースで動作します。

- **ストレージの分離:** データは専用のオブジェクトストレージバケットに個別に保存されます。

- **個別の VPC またはサブネット:** **Control Plane**（管理タスク）と **Data Plane**（運用処理）は、分離された個別の VPC またはサブネットに存在します。

## 認証\{#authentication}

Zilliz Cloud は、安全なユーザー認証に OAuth0 を使用しています。

- シングルサインオン（SSO）をサポートしています。

- 多要素認証（MFA）をサポートしています。

- API キーとクラスター認証情報を通じてクラスターへのアクセスを提供します。



詳細は、[シングルサインオン（SSO）](./single-sign-on)、[MFA](/docs/byoc/multi-factor-auth)、[クラスター認証情報](/docs/byoc/cluster-credentials) を参照してください。


## アクセス制御\{#access-control}

きめ細かなロールベースのアクセス制御を提供します。

- 階層化された権限（組織、プロジェクト、クラスター）があります。

- 権限の割り当てを簡素化する事前定義済みロールがあります。

- コンソールでの直感的な操作と、アプリからのプログラムによるアクセスの両方を利用できます。

詳細は、Access Control Explained を参照してください。

## 安全なネットワークアクセス\{#secure-network-access}

Zilliz Cloud は、次の方法でネットワーク通信を保護します。

- **コンソール IP 許可リスト:** 許可された IP 範囲（CIDR ブロック）によってコンソールへのアクセスを制限します。


- **プライベートリンク:** お客様の VPC と Zilliz Cloud のコントロールプレーンとの間に、安全でプライベートな接続を確立します。


## データ暗号化\{#data-encryption}

### 転送中\{#in-transit}

- TLS 1.2 以上の HTTPS/gRPC。

- AES-256 暗号化により、安全なデータ転送を確保します。

### 保存時\{#at-rest}

- Disk/Object Storage 上の保存データは、AES-256（256 ビット Advanced Encryption Standard）暗号化アルゴリズムを使用して暗号化されます。

## 監査ログとモニタリング\{#audit-logging-and-monitoring}

監査ログを通じて可視性と説明責任を維持します。

- コントロールプレーンとデータプレーンの両方にわたるアクティビティを記録します。

- ログをストレージソリューションに直接ストリーミングします。

- サードパーティツールを活用してログを分析します。

詳細は、[VectorDB 監査ログ](./audit-logs) を参照してください。

## データの整合性とバックアップ\{#data-integrity-and-backup}

データの可用性と復元を確保します。

- 自動バックアップと手動バックアップのオプション。

- データを復元するためのごみ箱機能（保持期間が定義されています）。



詳細は、[バックアップの作成](./create-backup) および [ごみ箱の使用](/docs/byoc/use-recycle-bin) を参照してください。


## 証明書と TLS\{#certificates-and-tls}

Zilliz Cloud は、安全な接続を確保します。

- SSL 証明書に Let's Encrypt と AWS Certificate Manager を使用します。

- 有効期限の 30 日前に証明書を自動更新します（有効期間：90 日）。

- TLS 1.2 以上のみをサポートしています。

<Admonition type="info" title="Notes">

双方向 TLS（mTLS）は現在利用できません。

</Admonition>

## まとめ\{#summary}

Zilliz Cloud は、常にデータセキュリティを最優先事項としています。包括的な暗号化、厳格な認証、堅牢なアクセス制御、プライベートネットワーク、一貫した監査実践を通じてデータセキュリティを重視し、データの機密性、完全性、可用性を維持しています。
