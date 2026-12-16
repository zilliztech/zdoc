---
title: "オフライン移行 | BYOC"
slug: /offline-migration
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "オフライン移行では、ソースの Zilliz Cloud クラスターからターゲットの Zilliz Cloud クラスターへ、既存のすべてのデータを転送します。この方法は、同じ組織内と異なる組織間の両方の移行をサポートします。計画メンテナンス中や小規模なデータベース移行など、一時的な書き込み中断が許容されるシナリオに適しています。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-offline-migration
sidebar_label: "オフライン移行"
sidebar_position: 9
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/offline-migration/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# オフライン移行

オフライン移行では、ソースの Zilliz Cloud クラスターからターゲットの Zilliz Cloud クラスターへ、既存のすべてのデータを転送します。この方法は、同じ組織内と異なる組織間の両方の移行をサポートします。計画メンテナンス中や小規模なデータベース移行など、一時的な書き込み中断が許容されるシナリオに適しています。

<Admonition type="info" title="Notes">

カットオーバー中もアプリケーションがソースクラスターへの書き込みを続けると、ターゲットクラスターで新しいエンティティ、特に移行ジョブの完了後に挿入されたエンティティが欠落する可能性があります。ターゲットデータを完全な状態に保つには、カットオーバーの期間を設定し、ソースクラスターへの書き込みを一時停止して、移行ジョブが完了するまで待機します。その後、ターゲットクラスターを検証し、ターゲットクラスターでのみ書き込みを再開してください。

</Admonition>

## 移行機能\{#migration-capabilities}


### 移行スコープのオプション\{#migration-scope-options}

| 移行タイプ | 説明 | ユースケース |
| --- | --- | --- |
| 同じプロジェクト内 | 同じ Zilliz Cloud プロジェクト内の既存クラスター間での移行 | クラスターのアップグレード、パフォーマンス最適化、データ統合 |
| プロジェクト間または組織間 | 異なる Zilliz Cloud プロジェクトまたは組織の既存クラスター間での移行 | 企業合併、部門移管、マルチテナントシナリオ |

### データの直接転送\{#direct-data-transfer}

オフライン移行は、次の特性を持つ Zilliz Cloud クラスター間の直接データレプリケーションを実行します。

- **スキーマの保持**: ソーススキーマは変更されずにターゲットクラスターへ転送されます

- **フィールドの変更なし**: 移行中にフィールドの名前変更、データ型の変更、フィールド属性の変更はできません

- **自動インデックス作成**: ターゲットクラスターのベクトルフィールドには AUTOINDEX が自動的に作成されます

- **1 回限りのデータコピー**: オフライン移行では、移行ジョブの実行中にソースクラスターからデータをコピーします。移行ジョブの完了後、新しい書き込みでターゲットクラスターが同期され続けることはありません。

## 事前準備\{#prerequisites}

オフライン移行を開始する前に、次の要件を満たしていることを確認してください。

### 一般要件\{#general-requirements}

| 要件 | 詳細 |
| --- | --- |
| ユーザー権限 | **Organization Owner** または **Project Admin** のロール |
| ソースクラスターへのアクセス | ソースクラスターにはパブリックインターネットからアクセスできる必要があります。 |
| ターゲットクラスターの容量 | ソースデータを格納するのに十分な CU サイズが必要です（[CU 計算ツール](https://zilliz.com/pricing#calculator) を使用してください）。 |

### プロジェクトまたは組織をまたぐ移行の要件\{#cross-project-or-organization-migration-requirements}

| 要件 | 詳細 |
| --- | --- |
| 接続資格情報 | ソースクラスターのパブリックエンドポイント、API キー、またはクラスターのユーザー名とパスワード |
| ネットワークアクセス | ターゲット組織からソースクラスターに接続できること |

### カットオーバーの計画\{#plan-the-cutover}

オフライン移行を開始する前に、アプリケーションがソースクラスターへの書き込みを一時的に停止できるカットオーバー期間を選択してください。データの欠落を防ぐには、次の手順に従ってください。

1. 最終移行および検証の期間の前に、ソースクラスターへの書き込みを一時停止します。

1. 移行ジョブを実行し、ジョブステータスが **Successful** に変わるまで待機します。

1. たとえば、エンティティ数を確認したり、最近挿入されたエンティティをサンプリングしたりして、ターゲットクラスター内のデータを検証します。

1. アプリケーションの読み取りと書き込みをターゲットクラスターに切り替えます。

1. 書き込みはターゲットクラスターでのみ再開します。

移行したデータが完全であることを確認するまで、ソースクラスターを利用可能な状態に保ちます。

## はじめに\{#getting-started}

次のデモでは、2 つの Zilliz Cloud クラスター間でオフライン移行を実行する方法を紹介します。

<Supademo id="cmwudj94u04byqmmgbmfjzjd5" title=""  />

<Procedures>

1. プロジェクトのサイドバーで、**Management** の下にある **Migrations** を選択します。

1. **Zilliz to Zilliz Migration** カードで **Offline** を選択します。

1. **Select Source Location** を開き、ソースの組織、プロジェクト、クラスター、データベースを選択します。移行するコレクションを選択します。

1. **Select Target Location** を開き、ターゲットのクラスターとデータベースを選択します。選択したコレクションを確認してから、**Next** をクリックします。

1. **Index Build Level** ページでコレクションを選択し、そのインデックスを確認します。インデックス化された各 FloatVector、Float16Vector、BFloat16Vector フィールドに対して、**Capacity-first**、**Balanced**、**Precision-first** のいずれかを選択できます。3つのレベルのストレージ容量と検索再現率を比較するには、[インデックス構築レベルの調整](./tune-index-build-level) を参照してください。ウィザードでは、利用可能な場合にソースの構築レベルが表示されます。デフォルトの移行ルールを使用するには、選択内容を変更しないでください。他のインデックスは、それらのルールに自動的に従います。

1. **Migrate** をクリックして移行を開始します。**Jobs** を開き、進行状況を追跡します。

</Procedures>

<Admonition type="info" title="Notes">

移行したコレクションは、検索またはクエリ操作にすぐには使用できません。検索およびクエリ機能を有効にするには、Zilliz Cloud でコレクションを手動でロードする必要があります。詳細については、[ロードとリリース](./load-release-collections) を参照してください。

</Admonition>
