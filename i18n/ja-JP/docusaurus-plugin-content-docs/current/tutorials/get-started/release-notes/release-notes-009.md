---
title: "リリースノート（2022年12月5日） | Cloud"
slug: /release-notes-009
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud の大幅なアップデートが一般提供開始されたことをお知らせします。このリリースでは、Zilliz Cloud サービスの新しいコンソールが導入され、新しいクラウドリージョンがサポートされ、プライベートリンクによる安全なクラスターアクセスが可能になりました。 | Cloud"
type: origin
displayed_sidebar: releasesSidebar
token: cloud-release-notes-009
sidebar_label: "2022年12月5日"
sidebar_position: 41
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/release-notes-009/source.md"

---

# リリースノート（2022年12月5日）

Zilliz Cloud の大幅なアップデートが一般提供開始されたことをお知らせします。このリリースでは、Zilliz Cloud サービスの新しいコンソールが導入され、新しいクラウドリージョンがサポートされ、プライベートリンクによる安全なクラスターアクセスが可能になりました。

- Zilliz Cloud サービスの新しい UI

    このリリースでは、Zilliz Cloud の新しい UI を導入できることをお知らせします。まったく新しい UI のツリーベースのナビゲーション構造により、より直感的なガイダンスを利用できます。すべての機能は 5 つのカテゴリに分類されています。

    これらの機能はすべて、Zilliz Cloud で 90 日間の無料トライアルとして利用できるようになりました。[今すぐお試しください！](https://cloud.zilliz.com/)

- AWS リージョン **US-East-2** のサポート

    Zilliz Cloud が新しい AWS リージョン **US-East-2** でのサービスデプロイをサポートするようになったことをお知らせします。現在サポートされているリージョンは、AWS の **US-West-2** と **US-East-2** です。

- プライベートリンク

    プライベートリンクは、アプリケーションからデータベースへのプライベート接続を提供します。プライベートリンクのソリューションは、Zilliz Cloud サービスへのプライベートでより安全かつより効率的な接続というニーズに応えます。

    プライベートリンクを使用してデータベース接続を設定するには、VPC エンドポイントを Zilliz Cloud に登録してプライベートリンクを作成し、そのリンクをエンドポイントの DNS 名にマッピングする必要があります。

    詳細については、[Set up a PrivateLink (AWS)](/docs/setup-a-private-link-aws) を参照してください。

- 大容量ファイルからのデータインポート

    Zilliz Cloud が大容量ファイルからのデータインポートをサポートするようになったことをお知らせします。最大 512 MB のファイルからコレクションにデータを一括挿入できます。ファイルは、S3 バケットまたはローカルディスクのいずれかに配置できます。

    詳細については、[データインポートの実践ガイド](/docs/data-import-zero-to-hero) を参照してください。
