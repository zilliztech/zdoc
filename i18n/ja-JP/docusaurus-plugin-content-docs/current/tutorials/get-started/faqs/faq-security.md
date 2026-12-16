---
title: "FAQ: セキュリティ | Cloud"
slug: /faq-security
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このトピックでは、Zilliz Cloud プラットフォームにおけるデータセキュリティに関連する潜在的な問題を、認証局、証明書の有効期間、証明書の有効期限を確認する手順、サポートされている Transport Layer Security（TLS）バージョン、認証方法を含めて説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-faq-security
sidebar_label: "FAQ: セキュリティ"
sidebar_position: 23
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/faq-security/source.md"

---

# FAQ: セキュリティ

このトピックでは、Zilliz Cloud プラットフォームにおけるデータセキュリティに関連する潜在的な問題を、認証局、証明書の有効期間、証明書の有効期限を確認する手順、サポートされている Transport Layer Security（TLS）バージョン、認証方法を含めて説明します。

## 目次\{#contents}

- [Zilliz Cloud クラスターエンドポイントの認証局は何ですか？](#what-is-the-certificate-authority-for-zilliz-cloud-cluster-endpoints)
- [Zilliz Cloud クラスターの証明書の有効期間はどれくらいですか？](#what-is-the-certificate-validity-period-for-my-zilliz-cloud-cluster)
- [証明書の有効期限が切れているかどうかを確認するにはどうすればよいですか？](#how-can-i-check-whether-a-certificate-expires)
- [Zilliz Cloud ではどの TLS バージョンがサポートされていますか？](#which-tls-versions-are-supported-on-zilliz-cloud)
- [Zilliz Cloud は mTLS をサポートしていますか？](#does-zilliz-cloud-support-mtls)

## FAQ\{#faqs}

### Zilliz Cloud クラスターエンドポイントの認証局は何ですか？\{#what-is-the-certificate-authority-for-zilliz-cloud-cluster-endpoints}

Zilliz Cloud は、**Let's Encrypt** を使用して、AWS、Google Cloud Platform（GCP）、および Microsoft Azure でホストされている Zilliz Cloud クラスターの証明書を発行し、署名します。

さらに、Zilliz Cloud は、AWS 上の Zilliz Cloud クラスターの証明書を発行およびローテーションするために、**AWS Certificate Manager（ACM）** を採用しています。

### Zilliz Cloud クラスターの証明書の有効期間はどれくらいですか？\{#what-is-the-certificate-validity-period-for-my-zilliz-cloud-cluster}

Zilliz Cloud クラスターに発行される証明書は、発行日から **90 日間**有効で、有効期限の **30 日前**に自動的にローテーションされます。

### 証明書の有効期限が切れているかどうかを確認するにはどうすればよいですか？\{#how-can-i-check-whether-a-certificate-expires}

次のコマンドを実行すると、Zilliz Cloud クラスターの証明書の有効期限が切れているかどうかを確認できます。

次の例のコマンドでは、GCP にクラスターを作成済みで、そのインスタンス ID が `inxx-xxxxxxxxxxxxxxxxx` であることを前提としています。対象クラスターのエンドポイントが、`:443` など正しいポート番号で終わることを確認してください。

```bash
echo | openssl s_client -showcerts -connect inxx-xxxxxxxxxxxxxxxxx.gcp-us-west1.vectordb.zillizcloud.com:443 2> /dev/null | openssl x509 -noout -enddate
```

コマンドの出力は次のようになります。

```bash
notAfter=Jul  7 06:58:17 2025 GMT
```

### Zilliz Cloud ではどの TLS バージョンがサポートされていますか？\{#which-tls-versions-are-supported-on-zilliz-cloud}

セキュリティ上の理由から、Zilliz Cloud は **TLS 1.2** および **TLS 1.2+** のみをサポートしています。TLS 1.0 および TLS 1.1 はサポートされていません。

### Zilliz Cloud は mTLS をサポートしていますか？\{#does-zilliz-cloud-support-mtls}

Zilliz Cloud は現在、一方向の TLS 認証のみをサポートしており、双方向の TLS 認証はサポートしていません。
