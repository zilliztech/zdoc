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
sidebar_position: 2
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/data-security/source.md"

---

import Admonition from '@theme/Admonition';

# データセキュリティ

データセキュリティは Zilliz Cloud に不可欠です。このドキュメントでは、Zilliz Cloud がデータを包括的に保護するために実施している主な対策とポリシーをまとめています。

## アカウントとプライバシーの保護\{#account-and-privacy-protection}

Zilliz Cloud は、登録時からユーザーデータを次の方法で保護します。

- 高度な暗号化アルゴリズム（SHA-256、bcrypt）を使用します。

- ユーザー名とパスワードを内部的に保存しないという厳格なポリシーを遵守します。


## データの分離とレジデンシー\{#data-isolation-and-residency}

Zilliz Cloud は、クラスターに対して堅牢な分離と保護を提供します。


- **複数のデータレジデンシーオプション**: 好みのクラウドプロバイダーとリージョンにクラスターを作成できます。詳細は、[クラウドプロバイダーとリージョン](./cloud-providers-and-regions) を参照してください。



- **Dedicated 名前空間:** 各 Dedicated クラスターは、カスタマイズされたネットワークポリシーを備えた分離された名前空間で動作します。

- **ストレージの分離:** データは専用のオブジェクトストレージバケットに個別に保存されます。

- **個別の VPC またはサブネット:** **Control Plane**（管理タスク）と **Data Plane**（運用処理）は、分離された個別の VPC またはサブネットに配置されます。

## 認証\{#authentication}

Zilliz Cloud は、安全なユーザー認証に OAuth0 を使用します。

- シングルサインオン（SSO）をサポートします。

- 多要素認証（MFA）をサポートします。

- API キーとクラスター認証情報を通じてクラスターへのアクセスを提供します。


詳細は、[シングルサインオン（SSO）](./single-sign-on)、[MFA](/docs/multi-factor-auth)、[クラスター認証情報](/docs/cluster-credentials) を参照してください。



## アクセス制御\{#access-control}

きめ細かなロールベースのアクセス制御を提供します。

- 組織、プロジェクト、クラスターの階層化された権限を提供します。

- 権限の割り当てを簡素化する事前定義済みのロールを提供します。

- コンソールでの直感的な操作と、アプリからのプログラムによるアクセスの両方が利用できます。

詳細は、アクセス制御の解説を参照してください。

## セキュアなネットワークアクセス\{#secure-network-access}

Zilliz Cloud は、次の方法でネットワーク上のやり取りを保護します。

- **コンソール IP 許可リスト:** 許可された IP 範囲（CIDR ブロック）によってコンソールへのアクセスを制限します。


- **クラスター IP 許可リスト:** IP 範囲によってクラスターのデータプレーンネットワークへのアクセスを制限します。


- **プライベートリンク:** VPC と Zilliz Cloud のコントロールプレーン間に、安全でプライベートな接続を確立します。


詳細は、[クラスター IP 許可リストを設定する](./setup-whitelist)、[PrivateLink を設定する（AWS）](./setup-a-private-link-aws)、[Private Service Connect を設定する（GCP）](./setup-a-private-link-gcp)、[Private Link を設定する（Azure）](./setup-a-private-link-azure) を参照してください。


## データ暗号化\{#data-encryption}

### 転送中\{#in-transit}

- TLS 1.2 以上の HTTPS/gRPC を使用します。

- AES-256 暗号化によって、安全なデータ転送を確保します。

### 保存中\{#at-rest}

- ディスク/Object Storage に保存されたデータは、AES-256（256 ビット Advanced Encryption Standard）暗号化アルゴリズムを使用して暗号化されます。

## 監査ログとモニタリング\{#audit-logging-and-monitoring}

監査ログを通じて可視性と説明責任を維持します。

- コントロールプレーンとデータプレーンの両方にわたるアクティビティを記録します。

- ログをストレージソリューションに直接ストリーミングします。

- サードパーティ製ツールを活用してログを分析します。

詳細は、[VectorDB 監査ログ](./audit-logs) を参照してください。

## データの整合性とバックアップ\{#data-integrity-and-backup}

データの可用性と復旧を確保します。

- 自動バックアップと手動バックアップのオプションを提供します。

- データ復元用のごみ箱機能（保持期間を定義済み）を提供します。


詳細は、[バックアップを作成する](./create-backup) と [ごみ箱を使用する](/docs/use-recycle-bin) を参照してください。



## 証明書と TLS\{#certificates-and-tls}

Zilliz Cloud は、安全な接続を確保します。

- SSL 証明書に Let's Encrypt と AWS Certificate Manager を使用します。

- 有効期限の 30 日前に証明書を自動更新します（有効期間：90 日）。

- TLS 1.2 以上のみをサポートします。

<Admonition type="info" title="Notes">

双方向 TLS（mTLS）は現在利用できません。

</Admonition>

## まとめ\{#summary}

Zilliz Cloud は、常にデータセキュリティを最優先事項としています。包括的な暗号化、厳格な認証、堅牢なアクセス制御、プライベートネットワーキング、一貫した監査慣行を通じてデータセキュリティを重視し、データの機密性、整合性、可用性を維持しています。
