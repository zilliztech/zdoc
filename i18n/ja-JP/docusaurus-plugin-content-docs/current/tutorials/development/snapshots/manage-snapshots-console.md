---
title: "スナップショットの管理（コンソール） | Cloud"
slug: /manage-snapshots-console
beta: ON REQUEST
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "SDK を使用してプログラムでスナップショットを管理する代わりに、Zilliz Cloud コンソールでも管理できます。このガイドでは、スナップショットの作成、新しいコレクションへの復元、削除、および Zilliz Cloud がスケジュールに従ってスナップショットを作成するためのスナップショットポリシーの構成方法について説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-manage-snapshots-console
sidebar_label: "スナップショットの管理（コンソール）"
sidebar_position: 61
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/manage-snapshots-console/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# スナップショットの管理（コンソール）

SDK を使用してプログラムでスナップショットを管理する代わりに、Zilliz Cloud コンソールでも管理できます。このガイドでは、スナップショットの作成、新しいコレクションへの復元、削除、および Zilliz Cloud がスケジュールに従ってスナップショットを作成するためのスナップショットポリシーの構成方法について説明します。

<NextChannel action="exclude">

<Admonition type="info" title="Note">

この機能は Dedicated クラスターでのみ利用できます。

</Admonition>

</NextChannel>

<NextChannel action="include">

<Admonition type="info" title="Note">

この機能は Dedicated クラスターでのみ利用できます。

スナップショットはグローバルクラスターでは利用できません。Dedicated クラスターをグローバルクラスターに変換すると、変換前に作成されたスナップショットはすべて利用できなくなります。

</Admonition>

</NextChannel>

## スナップショットを作成する\{#create-a-snapshot}

このデモでは、**Dedicated-02** という名前の Dedicated クラスターで、**medium_articles** という名前のコレクションのスナップショットを作成します。

<Supademo id="cmwlhd6h70406qmp5nxi8f8p5" title=""  />

<Procedures>

1. 左側のナビゲーションツリーで **Serving クラスター** をクリックし、対象のクラスターを特定します。

1. クラスターツリーで対象のコレクションの名前をクリックします。

1. **Snapshots** タブを選択します。

1. このコレクションのスナップショットを作成するには、**+ Snapshot** をクリックします。

1. 表示された **Create snapshot** ダイアログで、作成するスナップショットの名前と任意の説明を設定します。

1. **Create** をクリックします。

</Procedures>

## スナップショットを復元する\{#restore-a-snapshot}

一覧に表示されたスナップショットは、新しいコレクションに復元できます。

<Supademo id="cmwlhrk0n0001qmbeoz4dmv8n" title=""  />

<Procedures>

1. **Snapshots** タブで対象のスナップショットを特定します。

1. **Actions** で **...** をクリックし、ドロップダウンリストから **Restore** をクリックします。

1. 表示された **Restore snapshot** ダイアログで、

    1. 対象のデータベースを設定します。

    1. 新しいコレクション名を設定します。

1. **Restore** をクリックします。

1. ステータスが **Successful** に変わるまで、復元の進行状況を監視します。

</Procedures>

## スナップショットを削除する\{#drop-a-snapshot}

不要になったスナップショットは削除できます。

<Supademo id="cmwli4yvy001bqmbe279hp4w6" title=""  />

<Procedures>

1. **Snapshots** タブで対象のスナップショットを特定します。

1. **Actions** で **...** をクリックし、ドロップダウンリストから **Delete** をクリックします。

1. 表示された **Delete snapshot** ダイアログで、

    1. 対象のスナップショットの名前をコピーします。

    1. 下のテキストボックスに貼り付けます。

1. **Delete** をクリックします。

</Procedures>

## スケジュールポリシーを構成する\{#configure-schedule-policies}

別の方法として、Zilliz Cloud がコレクションのスナップショットを作成するスケジュールポリシーを構成できます。

<Supademo id="cmwlihgrl004gqmbehn5lg209" title=""  />

<Procedures>

1. 対象のコレクションで **Snapshots** タブを選択します。

1. **Snapshot policy** をオンにします。

1. 表示された **Snapshot Policy Settings** ダイアログで、

    1. 現在のポリシーのタイムゾーンを設定します。

    1. **Basic** モードと **Advanced** モードのいずれかを選択します。

        - **Basic** モードでは、Zilliz Cloud が定期的にスナップショットを作成する頻度、曜日、時刻を設定できます。

        - または、**Advanced** モードでは、`0 9 * * 1-5` などの cron 式を使用して間隔を指定できます。詳細は、[Cron 式について](./cron-expression) を参照してください。

    1. 保持期間を日数で設定します。

        デフォルト値は 7 日です。最大 30 日まで延長できます。

1. **Save** をクリックします。

</Procedures>
