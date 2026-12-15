---
title: "オフライン移行 | Cloud"
slug: /offline-migration
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "オフライン移行は、ソース Zilliz Cloud クラスターからターゲット Zilliz Cloud クラスターへ既存のすべてのデータを転送します。この方法は、同一組織内および異なる組織間の移行の両方をサポートします。計画メンテナンス中や小規模なデータベース移行など、一時的な書き込み中断を許容できるシナリオに最適です。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-offline-migration
sidebar_label: "オフライン移行"
sidebar_position: 1
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/offline-migration/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# オフライン移行

オフライン移行は、ソース Zilliz Cloud クラスターからターゲット Zilliz Cloud クラスターへ既存のすべてのデータを転送します。この方法は、同一組織内および異なる組織間の移行の両方をサポートします。計画メンテナンス中や小規模なデータベース移行など、一時的な書き込み中断を許容できるシナリオに最適です。

<Admonition type="info" title="Notes">

カットオーバー中にアプリケーションがソースクラスターへの書き込みを継続すると、ターゲットクラスターで新しいエンティティが欠落する可能性があります。特に、移行ジョブの完了後に挿入されたエンティティが該当します。ターゲットのデータを完全に保つには、カットオーバー時間帯を設定し、ソースクラスターへの書き込みを一時停止し、移行ジョブの完了を待ち、ターゲットクラスターを検証してから、ターゲットクラスターでのみ書き込みを再開してください。

</Admonition>

## 移行機能\{#migration-capabilities}


### クラスターの互換性\{#cluster-compatibility}

次の表は、異なるデプロイオプションのクラスター間における移行機能と制約を示しています。

<table>
   <tr>
     <th rowspan="2"><p><strong>ソース</strong></p></th>
     <th colspan="3"><p><strong>ターゲット</strong></p></th>
   </tr>
   <tr>
     <td><p>Free クラスター</p></td>
     <td><p>Serverless クラスター</p></td>
     <td><p>Dedicated クラスター</p></td>
   </tr>
   <tr>
     <td><p>Free クラスター</p></td>
     <td><p>サポートされていません</p></td>
     <td><p>サポートされていません</p><p>（Free クラスターは Serverless クラスターにのみアップグレードできます。詳細については、<a href="./manage-cluster">クラスターの管理</a> を参照してください。）</p></td>
     <td><p>サポートされています</p><p>（Free クラスターを Dedicated クラスターにアップグレードすることもできます。詳細については、<a href="./manage-cluster">クラスターの管理</a> を参照してください。）</p></td>
   </tr>
   <tr>
     <td><p>Serverless クラスター</p></td>
     <td><p>サポートされていません</p></td>
     <td><p>サポートされています</p></td>
     <td><p>サポートされています</p></td>
   </tr>
   <tr>
     <td><p>Dedicated クラスター</p></td>
     <td><p>サポートされていません</p></td>
     <td><p>サポートされていません</p></td>
     <td><p>サポートされています</p></td>
   </tr>
</table>


### 移行範囲のオプション\{#migration-scope-options}

| 移行タイプ | 説明 | ユースケース |
| --- | --- | --- |
| 同一プロジェクト内 | 同じ Zilliz Cloud プロジェクト内の既存クラスター間で移行 | クラスターのアップグレード、パフォーマンス最適化、データ統合 |
| プロジェクトまたは組織をまたぐ | 異なる Zilliz Cloud プロジェクトまたは組織内の既存クラスター間で移行 | 企業合併、部門移管、マルチテナントのシナリオ |

### 直接データ転送\{#direct-data-transfer}

オフライン移行は、次の特徴を持つ Zilliz Cloud クラスター間の直接データレプリケーションを実行します。

- **スキーマの保持**: ソースのスキーマは変更されずにターゲットクラスターへ転送されます

- **フィールドの変更なし**: 移行中にフィールド名の変更、データ型の変更、フィールド属性の変更はできません

- **自動インデックス作成**: ターゲットクラスターのベクトルフィールドには AUTOINDEX が自動的に作成されます

- **1 回限りのデータコピー**: オフライン移行は、移行ジョブ中にソースクラスターからデータをコピーします。移行ジョブ完了後の新しい書き込みについて、ターゲットクラスターとの同期は維持されません。

## 事前準備\{#prerequisites}

オフライン移行を開始する前に、次の要件を満たしていることを確認してください。

### 一般要件\{#general-requirements}

| 要件 | 詳細 |
| --- | --- |
| ユーザー権限 | Organization Owner または Project Admin のロール |
| ソースクラスターへのアクセス | ソースクラスターはパブリックインターネットからアクセス可能である必要があります。 |
| ターゲットクラスターの容量 | ソースデータを収容するのに十分な CU サイズ（[CU 計算ツール](https://zilliz.com/pricing#calculator) を使用） |

### プロジェクトまたは組織をまたぐ移行の要件\{#cross-project-or-organization-migration-requirements}

| 要件 | 詳細 |
| --- | --- |
| 接続認証情報 | ソースクラスターのパブリックエンドポイント、API キー、またはクラスターのユーザー名とパスワード |
| ネットワークアクセス | ターゲット組織からソースクラスターへ接続できる必要があります。 |

### カットオーバーの計画\{#plan-the-cutover}

オフライン移行を開始する前に、アプリケーションがソースクラスターへの書き込みを一時的に停止できるカットオーバー時間帯を選択してください。データ欠落を避けるため、次の手順に従ってください。

1. 最終移行および検証の時間帯の前に、ソースクラスターへの書き込みを一時停止します。

1. 移行ジョブを実行し、ジョブのステータスが **Successful** に変わるまで待機します。

1. エンティティ数を確認したり、最近挿入されたエンティティをサンプリングしたりして、ターゲットクラスターのデータを検証します。

1. アプリケーションの読み取りと書き込みをターゲットクラスターに切り替えます。

1. 書き込みはターゲットクラスターでのみ再開します。

移行したデータが完全であることを確認するまで、ソースクラスターは利用可能な状態にしておいてください。

## はじめに\{#getting-started}

次のデモでは、2つの Zilliz Cloud クラスター間でオフライン移行を実行する方法を示します。

<Supademo id="cmwudj94u04byqmmgbmfjzjd5" title=""  />

<Procedures>

1. プロジェクトのサイドバーで、**Management** の下にある **Migrations** を選択します。

1. **Zilliz to Zilliz Migration** カードで、**Offline** を選択します。

1. **Select Source Location** を開き、ソースの組織、プロジェクト、クラスター、データベースを選択します。移行するコレクションを選択します。

1. **Select Target Location** を開き、ターゲットのクラスターとデータベースを選択します。選択したコレクションを確認し、**Next** をクリックします。

1. **Index Build Level** ページでコレクションを選択し、そのインデックスを確認します。インデックス付けされた各 FloatVector、Float16Vector、BFloat16Vector フィールドに対して、**Capacity-first**、**Balanced**、**Precision-first** のいずれかを選択できます。3つのレベルのストレージ容量と検索再現率を比較するには、[インデックスのビルドレベルを調整する](./tune-index-build-level) を参照してください。利用可能な場合、ウィザードにはソースのビルドレベルが表示されます。デフォルトの移行ルールを使用するには、選択内容を変更しないでください。他のインデックスには、これらのルールが自動的に適用されます。

1. **Migrate** をクリックして移行を開始します。**Jobs** を開いて進捗を追跡します。

</Procedures>

<Admonition type="info" title="Notes">

移行されたコレクションは、検索またはクエリ操作にすぐには使用できません。検索およびクエリ機能を有効にするには、Zilliz Cloud でコレクションを手動でロードする必要があります。詳細については、[ロードとリリース](./load-release-collections) を参照してください。

</Admonition>
