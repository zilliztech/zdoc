---
title: "Recycle Bin の使用 | BYOC"
slug: /use-recycle-bin
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud の Recycle Bin 機能は、意図的に削除された場合でも、トライアル期間の終了やサービス停止の結果として削除された場合でも、削除されたすべてのクラスターの記録を保持することでデータを保護します。気が変わった場合や誤ってクラスターを削除した場合でも、Recycle Bin ではクラスターを復元するための 30 日間の猶予期間が提供されます。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-use-recycle-bin
sidebar_label: "Recycle Bin の使用"
sidebar_position: 59
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/use-recycle-bin/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Recycle Bin の使用



Zilliz Cloud の Recycle Bin 機能は、意図的に削除された場合でも、トライアル期間の終了やサービス停止の結果として削除された場合でも、削除されたすべてのクラスターの記録を保持することでデータを保護します。気が変わった場合や誤ってクラスターを削除した場合でも、Recycle Bin ではクラスターを復元するための 30 日間の猶予期間が提供されます。


Recycle Bin を使用するには、**Organization Owner** である必要があります。


## Recycle Bin で削除されたクラスターを復元する\{#restore-a-dropped-cluster-in-the-recycle-bin}



![byoc-use-recycle-bin](https://zdoc-images.s3.us-west-2.amazonaws.com/byoc-use-recycle-bin.png "byoc-use-recycle-bin")


<Procedures>

1. 削除されたクラスターが属する組織に移動します。

1. 左側のナビゲーションメニューまたは上部のナビゲーションアイコンから **Recycle Bin** にアクセスします。

1. 復元するクラスターを特定します。**Actions** ドロップダウンから **Restore Full クラスター** を選択します。

1. 復元するクラスターを設定します。

    1. クラスターはこの組織内の別のプロジェクトに復元できますが、別のクラウドリージョンには復元できません。

    1. クラスターの名前を変更し、Query CU の数をリセットできます。

    1. 削除されたクラスターの保持方法によっては、復元ページで別のターゲット Milvus バージョンを選択できる場合があります。バージョンセレクターが利用可能な場合は、復元するクラスターの Milvus バージョンを選択します。バージョンセレクターが利用できない場合、復元されるクラスターは元のクラスターバージョンを使用し、ターゲットバージョンは変更できません。

    <Admonition type="info" title="Notes">

    クラスター内のコレクションのロード状態は保持されます。

    </Admonition>

1. **Restore** をクリックします。Zilliz Cloud は指定された属性でクラスターの作成を開始し、作成されたクラスターにデータを復元します。

1. 新しい復元ジョブが生成されます。[Jobs](./job-center) ページでクラスター復元の進行状況を確認できます。ジョブのステータスが **IN PROGRESS** から **SUCCESSFUL** に変わると、復元は完了します。

</Procedures>
