---
title: "オフライン移行 | BYOC"
slug: /offline-migration
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "オフライン移行は、ソース Zilliz Cloud クラスターからターゲット Zilliz Cloud クラスターへ既存のすべてのデータを転送します。この方法では、同じ組織内での移行と異なる組織間での移行の両方をサポートします。計画的メンテナンス時や小規模なデータベース移行など、一時的な書き込みの中断が許容されるシナリオに適しています。 | BYOC"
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

オフライン移行は、ソース Zilliz Cloud クラスターからターゲット Zilliz Cloud クラスターへ既存のすべてのデータを転送します。この方法では、同じ組織内での移行と異なる組織間での移行の両方をサポートします。計画的メンテナンス時や小規模なデータベース移行など、一時的な書き込みの中断が許容されるシナリオに適しています。

<Admonition type="info" title="Notes">

カットオーバー中にアプリケーションがソースクラスターへの書き込みを続けると、ターゲットクラスターで新しいエンティティが欠落する可能性があります。特に、移行ジョブの完了後に挿入されたエンティティは欠落する可能性があります。ターゲットデータを完全な状態に保つには、カットオーバー時間帯を設定し、ソースクラスターへの書き込みを一時停止して、移行ジョブが完了するまで待機します。その後、ターゲットクラスターを検証し、ターゲットクラスターでのみ書き込みを再開してください。

</Admonition>

## 移行機能\{#migration-capabilities}


### 移行範囲のオプション\{#migration-scope-options}

| 移行タイプ | 説明 | ユースケース |
| --- | --- | --- |
| 同じプロジェクト内 | 同じ Zilliz Cloud プロジェクト内の既存クラスター間で移行します | クラスターのアップグレード、パフォーマンス最適化、データ統合 |
| プロジェクト間または組織間 | 異なる Zilliz Cloud プロジェクトまたは組織にある既存クラスター間で移行します | 企業合併、部門移管、マルチテナントシナリオ |

### 直接データ転送\{#direct-data-transfer}

オフライン移行は、次の特性を備えた直接データレプリケーションを Zilliz Cloud クラスター間で実行します。

- **スキーマの保持**: ソーススキーマは変更されずにターゲットクラスターへ転送されます。

- **フィールドの変更不可**: 移行中は、フィールド名の変更、データ型の変更、フィールド属性の変更はできません。

- **インデックスの自動作成**: AUTOINDEX がターゲットクラスターのベクトルフィールドに対して自動的に作成されます。

- **1 回限りのデータコピー**: オフライン移行では、移行ジョブの実行中にソースクラスターからデータをコピーします。移行ジョブの完了後は、ターゲットクラスターを新しい書き込みと同期し続けることはありません。

## 事前準備\{#prerequisites}

オフライン移行を開始する前に、次の要件を満たしていることを確認してください。

### 一般的な要件\{#general-requirements}

| 要件 | 詳細 |
| --- | --- |
| ユーザー権限 | Organization Owner または Project Admin のロール |
| ソースクラスターへのアクセス | パブリックインターネットからのソースクラスターへのアクセス |
| ターゲットクラスターの容量 | ソースデータを収容するのに十分な CU サイズ（[CU 計算ツール](https://zilliz.com/pricing#calculator) を使用） |

### プロジェクト間または組織間の移行要件\{#cross-project-or-organization-migration-requirements}

| 要件 | 詳細 |
| --- | --- |
| 接続認証情報 | ソースクラスターのパブリックエンドポイント、API キー、またはクラスターのユーザー名とパスワード |
| ネットワークアクセス | ターゲット組織からソースクラスターへの接続 |

### カットオーバーの計画\{#plan-the-cutover}

オフライン移行を開始する前に、アプリケーションがソースクラスターへの書き込みを一時的に停止できるカットオーバー時間帯を選択してください。データの欠落を防ぐには、次の手順に従ってください。

1. 最終的な移行および検証の時間帯より前に、ソースクラスターへの書き込みを一時停止します。

1. 移行ジョブを実行し、ジョブのステータスが **Successful** に変わるまで待機します。

1. エンティティ数を確認し、最近挿入されたエンティティをサンプリングするなどして、ターゲットクラスター内のデータを検証します。

1. アプリケーションの読み取りと書き込みをターゲットクラスターに切り替えます。

1. ターゲットクラスターでのみ書き込みを再開します。

移行されたデータが完全であることを確認するまで、ソースクラスターを利用可能な状態に保ってください。

## はじめに\{#getting-started}

次のデモでは、2つの Zilliz Cloud クラスター間でオフライン移行を実行する方法を示します。

<Supademo id="cmwudj94u04byqmmgbmfjzjd5" title=""  />

<Procedures>

1. プロジェクトのサイドバーで、**Management** の下にある **Migrations** を選択します。

1. **Zilliz to Zilliz Migration** カードで **Offline** を選択します。

1. **Select Source Location** を開き、ソース組織、プロジェクト、クラスター、データベースを選択します。移行するコレクションを選択します。

1. **Select Target Location** を開き、ターゲットクラスターとデータベースを選択します。選択したコレクションを確認してから、**Next** をクリックします。

1. **Index Build Level** ページでコレクションを選択して、そのインデックスを確認します。インデックス付きの各 FloatVector、Float16Vector、BFloat16Vector フィールドに対して、**Capacity-first**、**Balanced**、または **Precision-first** を選択できます。3つのレベルのストレージ容量と検索再現率を比較するには、[Index Build Level の調整](./tune-index-build-level) を参照してください。ウィザードでは、利用可能な場合にソースのビルドレベルが表示されます。デフォルトの移行ルールを使用するには、選択内容を変更しないでください。その他のインデックスには、これらのルールが自動的に適用されます。

1. **Migrate** をクリックして移行を開始します。**Jobs** を開いて進行状況を追跡します。

</Procedures>

<Admonition type="info" title="Notes">

移行されたコレクションは、すぐには検索またはクエリ操作に使用できません。検索およびクエリ機能を有効にするには、Zilliz Cloud でコレクションを手動でロードする必要があります。詳細については、[Load & Release](./load-release-collections) を参照してください。

</Admonition>
