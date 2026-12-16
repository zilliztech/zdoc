---
title: "データセキュリティ | Cloud"
slug: /data-security
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "データセキュリティは Zilliz Cloud に不可欠です。このドキュメントでは、Zilliz Cloud がデータを包括的に保護するために実施している主要な対策とポリシーについて概説します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-data-security
sidebar_label: "データセキュリティ"
sidebar_position: 3
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/data-security/source.md"

---

import Admonition from '@theme/Admonition';

# データセキュリティ

データセキュリティは Zilliz Cloud に不可欠です。このドキュメントでは、Zilliz Cloud がデータを包括的に保護するために実施している主要な対策とポリシーについて概説します。

## アカウントとプライバシーの保護\{#account-and-privacy-protection}

Zilliz Cloud は、登録時点以降、ユーザーデータを次の方法で保護します。

- 高度な暗号アルゴリズム（SHA-256、bcrypt）を使用しています。

- ユーザー名とパスワードを内部に保存しない厳格なポリシーを順守しています。


## データの分離とレジデンシー\{#data-isolation-and-residency}

Zilliz Cloud は、クラスターに対して堅牢な分離と保護を提供します。


- **複数のデータレジデンシーオプション**: 希望するクラウドプロバイダーとリージョンにクラスターを作成できます。詳細については、[クラウドプロバイダーとリージョン](./cloud-providers-and-regions) を参照してください。



- **Dedicated 名前空間:** 各 Dedicated クラスターは、専用に調整されたネットワークポリシーを備えた分離された名前空間で動作します。

- **ストレージの分離:** データは専用のオブジェクトストレージバケットに個別に保存されます。

- **VPC またはサブネットの分離:** **コントロールプレーン**（管理タスク）と **データプレーン**（運用処理）は、分離された別々の VPC またはサブネットに存在します。

## 認証\{#authentication}

Zilliz Cloud は、安全なユーザー認証のために OAuth0 を使用しています。

- シングルサインオン（SSO）をサポートしています。

- 多要素認証（MFA）をサポートしています。

- API キーとクラスター認証情報を使用したクラスターアクセスを提供します。


詳細については、[シングルサインオン（SSO）](./single-sign-on)、[MFA](/docs/multi-factor-auth)、[クラスター認証情報](/docs/cluster-credentials) を参照してください。



## アクセス制御\{#access-control}

粒度の細かいロールベースのアクセス制御を提供します。

- 階層型の権限（組織、プロジェクト、クラスター）を備えています。

- 権限の割り当てを簡素化するための定義済みロールを提供しています。

- コンソールでの直感的な操作と、アプリからのプログラムによるアクセスの両方を利用できます。

詳細については、Access Control Explained を参照してください。

## セキュアなネットワークアクセス\{#secure-network-access}

Zilliz Cloud は、次の方法でネットワーク通信を保護します。

- **コンソール IP 許可リスト:** 許可された IP 範囲（CIDR ブロック）によってコンソールへのアクセスを制限します。


- **クラスター IP 許可リスト**: IP 範囲によってクラスターのデータプレーンのネットワークアクセスを制限します。


- **プライベートリンク:** VPC と Zilliz Cloud コントロールプレーンの間に、安全でプライベートな接続を確立します。


詳細については、[クラスター IP 許可リストの設定](./setup-whitelist)、[PrivateLink（AWS）の設定](./setup-a-private-link-aws)、[Private Service Connect（GCP）の設定](./setup-a-private-link-gcp)、[Private Link（Azure）の設定](./setup-a-private-link-azure) を参照してください。


## データ暗号化\{#data-encryption}

### 転送中\{#in-transit}

- TLS 1.2 以上の HTTPS/gRPC を使用しています。

- AES-256 暗号化によって、安全なデータ転送を保証します。

### 保存時\{#at-rest}

- Disk/Object Storage に保存されたデータは、AES-256（256 ビット Advanced Encryption Standard）暗号化アルゴリズムを使用して暗号化されます。

## 監査ログとモニタリング\{#audit-logging-and-monitoring}

監査ログを通じて可視性と説明責任を維持します。

- コントロールプレーンとデータプレーンの両方にわたるアクティビティを記録します。

- ログをストレージソリューションに直接ストリーミングします。

- サードパーティ製ツールを活用してログを分析します。

詳細については、[VectorDB 監査ログ](./audit-logs) を参照してください。

## データの整合性とバックアップ\{#data-integrity-and-backup}

データの可用性と復旧を確保します。

- 自動バックアップと手動バックアップのオプションを提供します。

- データ復元用のごみ箱機能があり、保持期間が定められています。


詳細については、[バックアップの作成](./create-backup) および [ごみ箱の使用](/docs/use-recycle-bin) を参照してください。



## 証明書と TLS\{#certificates-and-tls}

Zilliz Cloud は、安全な接続を確保します。

- SSL 証明書に Let's Encrypt と AWS Certificate Manager を使用しています。

- 有効期限の 30 日前に証明書を自動更新します（有効期間：90 日）。

- TLS 1.2 以上のみをサポートしています。

<Admonition type="info" title="Notes">

双方向 TLS（mTLS）は現在利用できません。

</Admonition>

## まとめ\{#summary}

Zilliz Cloud は、常にデータセキュリティを最優先事項としています。包括的な暗号化、厳格な認証、堅牢なアクセス制御、プライベートネットワーキング、一貫した監査プラクティスを通じてデータセキュリティを重視し、データの機密性、整合性、可用性を維持しています。
