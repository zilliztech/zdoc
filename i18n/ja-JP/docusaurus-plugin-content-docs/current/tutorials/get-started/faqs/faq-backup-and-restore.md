---
title: "FAQ: バックアップと復元 | Cloud"
slug: /faq-backup-and-restore
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このトピックでは、Zilliz Cloud でデータをバックアップおよび復元する際に発生する可能性がある問題と、その解決策を一覧で説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-faq-backup-and-restore
sidebar_label: "FAQ: バックアップと復元"
sidebar_position: 16
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/faq-backup-and-restore/source.md"

---

# FAQ: バックアップと復元

このトピックでは、Zilliz Cloud でデータをバックアップおよび復元する際に発生する可能性がある問題と、その解決策を一覧で説明します。

## 目次\{#contents}

- [バックアップ機能は Standard プランで利用できますか？](#is-the-backup-feature-available-in-the-standard-plan)
- [クラスターのバックアップを復元するときに Milvus のバージョンを選択できますか？](#can-i-choose-the-milvus-version-when-restoring-a-cluster-backup)

## FAQ\{#faqs}

### バックアップ機能は Standard プランで利用できますか？\{#is-the-backup-feature-available-in-the-standard-plan}

はい。バックアップの作成は、**Standard** プロジェクトの **Dedicated** クラスターで利用できます。

### クラスターのバックアップを復元するときに Milvus のバージョンを選択できますか？\{#can-i-choose-the-milvus-version-when-restoring-a-cluster-backup}

- 利用可能なオプションは、バックアップ、ソースクラスターのリージョン、およびバックアップと機能の互換性によって異なります。オプションには、安定版（GA）バージョン、パブリックプレビューバージョン、またはバックアップに記録された元のバージョンが含まれる場合があります。

- 元のバージョンは、バックアップがサポートされている復元ウィンドウ内にあり、互換性要件を満たしている場合にのみ利用できます。
