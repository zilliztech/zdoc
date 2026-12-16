---
title: "データセキュリティ | Cloud"
slug: /data-security
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "データセキュリティは Zilliz Cloud に不可欠です。このドキュメントでは、Zilliz Cloud がデータを包括的に保護するために実施している主な対策とポリシーをまとめています。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-data-security
sidebar_label: "データセキュリティ"
sidebar_position: 3
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/data-security/source.md"

---

import Admonition from '@theme/Admonition';

# データセキュリティ

データセキュリティは Zilliz Cloud に不可欠です。このドキュメントでは、Zilliz Cloud がデータを包括的に保護するために実施している主な対策とポリシーをまとめています。

## アカウントとプライバシーの保護\{#account-and-privacy-protection}

Zilliz Cloud は、登録時からユーザーデータを次の方法で保護します。

- 高度な暗号化アルゴリズム（SHA-256、bcrypt）を使用します。

- ユーザー名とパスワードを内部に保存しないという厳格なポリシーを順守します。


## データの分離と保存場所\{#data-isolation-and-residency}

Zilliz Cloud は、クラスターに対して堅牢な分離と保護を提供します。


- **複数のデータ所在地オプション**: 希望するクラウドプロバイダーとリージョンにクラスターを作成できます。詳細は、[クラウドプロバイダーとリージョン](./cloud-providers-and-regions) を参照してください。



- **Dedicated 名前空間:** 各 Dedicated クラスターは、専用のネットワークポリシーを備えた分離された名前空間で動作します。

- **ストレージの分離:** データは専用のオブジェクトストレージバケットに個別に保存されます。

- **異なる VPC またはサブネット:** **Control Plane**（管理タスク）と **Data Plane**（運用処理）は、それぞれ分離された VPC またはサブネットに配置されます。

## 認証\{#authentication}

Zilliz Cloud は、安全なユーザー認証に OAuth0 を利用しています。

- シングルサインオン（SSO）をサポートします。

- 多要素認証（MFA）をサポートします。

- API キーとクラスター認証情報によるクラスターアクセスを提供します。


詳細は、[シングルサインオン（SSO）](./single-sign-on)、[MFA](/docs/multi-factor-auth)、[クラスター認証情報](/docs/cluster-credentials) を参照してください。



## アクセス制御\{#access-control}

詳細かつロールベースのアクセス制御を提供します。

- 階層型の権限（組織、プロジェクト、クラスター）。

- 権限の割り当てを簡素化する定義済みロール。

- コンソールでの直感的な操作と、アプリからのプログラムによるアクセスの両方が利用できます。

詳細は、アクセス制御の説明を参照してください。

## セキュアなネットワークアクセス\{#secure-network-access}

Zilliz Cloud は、次の方法でネットワーク通信を保護します。

- **コンソール IP 許可リスト:** 許可された IP 範囲（CIDR ブロック）でコンソールへのアクセスを制限します。


- **クラスター IP 許可リスト**: IP 範囲でクラスターのデータプレーンネットワークアクセスを制限します。


- **Private Links:** VPC と Zilliz Cloud の Control Plane 間に安全でプライベートな接続を確立します。


詳細は、[クラスター IP 許可リストの設定](./setup-whitelist)、[PrivateLink の設定（AWS）](./setup-a-private-link-aws)、[Private Service Connect の設定（GCP）](./setup-a-private-link-gcp)、[Private Link の設定（Azure）](./setup-a-private-link-azure) を参照してください。


## データ暗号化\{#data-encryption}

### 転送中\{#in-transit}

- TLS 1.2 以上の HTTPS/gRPC。

- AES-256 暗号化により、安全なデータ転送を実現します。

### 保存時\{#at-rest}

- Disk/Object Storage に保存されたデータは、AES-256（256 ビット Advanced Encryption Standard）暗号化アルゴリズムを使用して暗号化されます。

## 監査ログとモニタリング\{#audit-logging-and-monitoring}

監査ログを通じて可視性と説明責任を維持します。

- Control Plane と Data Plane の両方にわたるアクティビティを記録します。

- ログをストレージソリューションに直接ストリーミングします。

- サードパーティツールを活用してログを分析します。

詳細は、[VectorDB 監査ログ](./audit-logs) を参照してください。

## データ整合性とバックアップ\{#data-integrity-and-backup}

データの可用性と復旧を確保します。

- 自動および手動のバックアップオプション。

- データ復元用の Recycle Bin 機能（保持期間を定義）。


詳細は、[バックアップの作成](./create-backup) と [Recycle Bin の使用](/docs/use-recycle-bin) を参照してください。



## 証明書と TLS\{#certificates-and-tls}

Zilliz Cloud は、安全な接続を確保します。

- SSL 証明書に Let's Encrypt と AWS Certificate Manager を使用します。

- 有効期限の 30 日前に証明書を自動更新します（有効期間：90 日）。

- TLS 1.2 以上のみをサポートします。

<Admonition type="info" title="Notes">

双方向 TLS（mTLS）は現在利用できません。

</Admonition>

## まとめ\{#summary}

Zilliz Cloud は常にデータセキュリティを最優先事項としています。包括的な暗号化、厳格な認証、堅牢なアクセス制御、プライベートネットワーク、一貫した監査慣行を通じてデータセキュリティを重視し、データの機密性、整合性、可用性を維持します。
