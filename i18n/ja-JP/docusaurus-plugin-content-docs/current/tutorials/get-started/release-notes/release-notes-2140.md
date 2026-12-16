---
title: "リリースノート（2025年3月27日） | Cloud"
slug: /release-notes-2140
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "今回のリリースでは、PRIVATE PREVIEW の2つの新機能として、BYOC-I という新しい BYOC デプロイオプションとデータプレーン監査ログ機能を導入します。前者は、クロスアカウントの IAM 認可を一切必要とせずに完全なデータ主権を確保するように設計されており、後者は、データプレーンで実行されるアクションの詳細なログを提供することで、データセキュリティを強化することを目的としています。これらの機能の提供に加えて、Zilliz Cloud はクレジット戦略も改訂しました。 | Cloud"
type: origin
displayed_sidebar: releasesSidebar
token: cloud-release-notes-2140
sidebar_label: "2025年3月27日"
sidebar_position: 19
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/release-notes-2140/source.md"

---

# リリースノート（2025年3月27日）

今回のリリースでは、**PRIVATE PREVIEW** の2つの新機能として、BYOC-I という新しい BYOC デプロイオプションと、データプレーン監査ログ機能を導入します。前者は、クロスアカウントの IAM 認可を一切必要とせずに完全なデータ主権を確保するように設計されており、後者は、データプレーンで実行されるアクションの詳細なログを提供することで、データセキュリティを強化することを目的としています。これらの機能の提供に加えて、Zilliz Cloud はクレジット戦略も改訂しました。

## Milvus の互換性\{#milvus-compatibility}

今回のリリースは **Milvus v2.4.x** と互換性があります。

クラスターを **Public Preview** にアップグレードする場合は、アップグレード後に **Milvus 2.5.x** の機能を利用できます。Zilliz Cloud コンソールの **クラスター Details** ページで **Try Preview Features** をクリックすると、**Public Preview** の機能について詳しく確認できます。

![Koy0bfMhuoaJ2ZxtVJfcUSl9n6d](https://zdoc-images.s3.us-west-2.amazonaws.com/koy0bfmhuoaj2zxtvjfcusl9n6d.png "Koy0bfMhuoaJ2ZxtVJfcUSl9n6d")

## BYOC-I：完全なデータ主権と強化されたプロジェクト管理機能を提供する新しいデプロイオプション\{#byoc-i-a-new-deployment-option-that-provides-complete-data-sovereignty-with-enhanced-project-management-capabilities}

BYOC-I の追加により、Zilliz BYOC では、標準の **BYOC** と **BYOC-I** という 2 つのデプロイオプションを提供するようになりました。

クロスアカウントの認可を必要とする標準の BYOC とは異なり、BYOC-I では、顧客が管理する VPC にデプロイされたエージェントが、Zilliz の VPC にあるコントロールパネルと、顧客が管理する VPC にあるデータプレーンとの間の唯一の接点として機能します。

Zilliz BYOC は、金融、医療、資源、教育、eコマースなど、厳格なコンプライアンス要件に直面している業界全体で、データガバナンスとコンプライアンスをサポートしています。より厳格な規制措置を必要とする企業や組織にとって、BYOC-I は完全なデータ主権を実現するための理想的なデプロイオプションです。

このリリースでは、標準の BYOC デプロイオプションを使用してデプロイされたプロジェクトの管理も改善され、**Suspend** と **Resume** の機能が追加されました。データプレーンを一時停止して EKS クラスターに関連付けられた EC2 インスタンスを解放することでインフラストラクチャのコストを削減し、任意のタイミングでデータプレーンを復元できます。

今回のリリースで、Zilliz BYOC は一般提供となりました。料金について詳しく知りたい場合、またはこの機能の利用を希望する場合は、[お問い合わせ](https://support.zilliz.com/hc/en-us) ください。

Zilliz BYOC のデプロイオプションの詳細については、[BYOC の概要](/docs/byoc/byoc-intro) を参照してください。デプロイ手順と強化されたプロジェクト管理機能については、[AWS への BYOC のデプロイ](/docs/byoc/deploy-byoc-aws) および [AWS への BYOC-I のデプロイ](/docs/byoc/deploy-byoc-i-aws) を参照してください。

## データプレーン監査ログ：監査用の包括的なアクションログでデータ操作を保護する\{#data-plane-audit-logs-protect-your-data-operations-with-comprehensive-action-logs-for-auditing}

監査ログを使用すると、管理者は Zilliz Cloud クラスター上でユーザー主導の操作と API 呼び出しを監視および追跡できます。この機能は、ベクトル検索、クエリ実行、インデックス管理、その他さまざまなデータ操作など、**データプレーン**のアクティビティの包括的な記録を提供します。また、セキュリティ監査、コンプライアンスレビュー、問題解決のために、データがどのようにアクセスされ、管理されているかについての洞察と可視性を提供します。

この機能を有効にすると、Zilliz Cloud は監査ログを指定されたオブジェクトストレージバケットにストリーミングします。その後、Snowflake などのサードパーティのデータウェアハウスサービスを使用して監査分析を行い、クラスターの規制コンプライアンス、データセキュリティ、運用監視を強化できます。

この機能は現在 **PRIVATE PREVIEW** です。ご関心がある場合は、料金の詳細について[お問い合わせ](https://support.zilliz.com/hc/en-us) いただくか、この機能をリクエストしてください。

クラスターで監査ログを有効にする手順の詳細については、[監査ログ](/docs/audit-logs) を参照してください。Snowflake などのサードパーティのデータウェアハウスサービスを使用して、収集した監査ログをより深く分析するには、[Amazon S3 向け Snowpipe の自動化](https://docs.snowflake.com/en/user-guide/data-load-snowpipe-auto-s3) を参照してください。

Zilliz Cloud では、コレクション、データベース、エンティティ（Search、HybridSearch、Insert、Upsert、Delete）、インデックス、パーティション、エイリアスに関連する 70 種類を超えるアクションとイベントを記録できるようになりました。今後のリリースでは、さらに多くのイベントが追加される予定です。対象となるアクションとイベントの詳細については、[監査ログリファレンス](/docs/audit-logs-ref) を参照してください。

## その他の機能強化\{#other-enhancements}

このリリース以降、Zilliz Cloud はクレジット戦略を調整しました。新しいクレジット戦略の詳細については、[クレジット](/docs/credits) を参照してください。
