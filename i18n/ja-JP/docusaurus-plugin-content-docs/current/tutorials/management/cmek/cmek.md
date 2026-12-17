---
title: "カスタマーマネージド暗号化キー | Cloud"
slug: /cmek
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud は、デフォルトで 256 ビットの Advanced Encryption Standard（AES-256）アルゴリズムを使用して、disk/object ストレージ上の保存データを暗号化します。最高レベルのセキュリティ要件を持つお客様向けに、Zilliz Cloud は、お客様のクラウドプロバイダーの Key Management Service（KMS）と Zilliz Cloud のカスタマーマネージド暗号化キー（CMEK）機能を組み合わせることで、追加のセキュリティレイヤーを提供します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-cmek
sidebar_label: "CMEK"
sidebar_position: 130
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/cmek/source.md"

---

import Admonition from '@theme/Admonition';
import DocCardList from '@theme/DocCardList';

# カスタマーマネージド暗号化キー

Zilliz Cloud は、デフォルトで 256 ビットの Advanced Encryption Standard（AES-256）アルゴリズムを使用して、disk/object ストレージ上の保存データを暗号化します。最高レベルのセキュリティ要件を持つお客様向けに、Zilliz Cloud は、お客様のクラウドプロバイダーの Key Management Service（KMS）と Zilliz Cloud のカスタマーマネージド暗号化キー（CMEK）機能を組み合わせることで、追加のセキュリティレイヤーを提供します。

## 暗号化の仕組み\{#how-encryption-works}

Zilliz Cloud では、カスタマーマネージド暗号化キーとは、お客様のクラウドプロバイダーの KMS によって作成され、クラスター内のデータを保護するために使用される暗号キーです。Zilliz Cloud の Business Critical プロジェクトに KMS キーを追加すると、そのキーを使用して、ディスク、オブジェクトストレージ、メッセージキューに保存されているデータを暗号化できます。

![Ehcyw7EZphWQO0bTJMDchzTYnIf](https://zdoc-images.s3.us-west-2.amazonaws.com/Ehcyw7EZphWQO0bTJMDchzTYnIf.png)

上の図に示すように、Zilliz Cloud は、ユーザーが提供した KMS キーを **ルートキー** として使用し、暗号化キーを階層的に管理します。

クラスター内では、各データベースが **暗号化ゾーン（EZ）** に関連付けられ、Zilliz Cloud は各ゾーンの暗号化キーを作成します。これは **暗号化ゾーンキー（EZK）** と呼ばれます。EZK を保護するため、Zilliz Cloud はルートキーを使用して EZK を暗号化し、暗号化された EZK を保存します。

Zilliz Cloud は、各データベースファイルに対して **データ暗号化キー（DEK）** を生成し、それを使用してファイルを暗号化します。DEK を保護するため、Zilliz Cloud は EZK で DEK を暗号化し、暗号化された DEK と暗号化されたファイルの両方を保存します。

ファイルにアクセスする際、Zilliz Cloud は暗号化された EZK を KMS に送信して復号し、復号された EZK を使用して暗号化された DEK を復号し、復号された DEK を使用してファイルを復号します。

## 暗号化の範囲\{#encryption-scope}

次の場所に保存されているデータ関連ファイルはすべて暗号化されます。

- バイナリログおよびインデックスファイルを含むオブジェクトストレージ、

- ローカルディスク、および

- メッセージキュー内の Insert/delete メッセージ。

## 制限事項\{#limitations}

<NextChannel action="exclude">

- カスタマーマネージド暗号化キーはプロジェクトレベルで管理されます。

- 各プロジェクトには最大 20 個の一意のキーを追加できます。重複するキーを追加すると失敗します。

- クラスターを暗号化した後は、データベース間でのコレクションの移行が禁止されます。

- KMS キーのクラウドプロバイダーおよびリージョンが、そのキーを使用する Zilliz Cloud クラスターのクラウドプロバイダーおよびリージョンと常に一致することを確認してください。

- Milvus v2.5.x と互換性のある既存のクラスターで CMEK を有効にするには、データをバックアップし、Milvus v2.6.x と互換性のある新しいクラスターに復元してください。クラスターをアップグレードしても、アップグレード前のデータは暗号化されません。

- Milvus v3.0.x と互換性のあるクラスターは、まだ CMEK をサポートしていません。Zilliz Cloud は自動アップグレード中に CMEK が有効なクラスターをスキップし、手動アップグレードを試行するとエラーが返され、クラスターは Milvus v2.6.x と互換性のあるままになります。

</NextChannel>

<NextChannel action="include">

- カスタマーマネージド暗号化キーはプロジェクトレベルで管理されます。

- 各プロジェクトには最大 20 個の一意のキーを追加できます。重複するキーを追加すると失敗します。

- クラスターを暗号化した後は、データベース間でのコレクションの移行が禁止されます。

- KMS キーのクラウドプロバイダーおよびリージョンが、そのキーを使用する Zilliz Cloud クラスターのクラウドプロバイダーおよびリージョンと常に一致することを確認してください。

- Milvus v2.5.x と互換性のある既存のクラスターで CMEK を有効にするには、データをバックアップし、Milvus v2.6.x と互換性のある新しいクラスターに復元してください。クラスターをアップグレードしても、アップグレード前のデータは暗号化されません。

- Milvus 3.0.x を実行しているクラスターでは、CMEK はサポートされていません。Zilliz Cloud は自動アップグレード中に CMEK が有効なクラスターをスキップし、手動アップグレードを試行するとエラーが返され、クラスターは Milvus v2.6.x と互換性のあるままになります。

</NextChannel>

<Admonition type="info" title="Notes">

現在、CMEK は AWS、Google Cloud、Microsoft Azure のリージョンで利用できます。その他のリージョンについては、[お問い合わせください](https://support.zilliz.com/hc/en-us)。

</Admonition>

## サポートされている KMS プロバイダー\{#supported-kms-providers}

次のキーマネジメントサービス（KMS）プロバイダーが利用可能です。

<DocCardList />
